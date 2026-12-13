import { useEffect, useState } from 'react';
import {
  Users,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  MessageSquare,
  Download,
  Save,
  Edit3,
  Search,
  Bell,
  BellOff,
  ImagePlus,
  Trash2,
  Plus,
  Send,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useJose } from './jose-provider';
import { toast } from 'sonner';

const API_URL = (
  (import.meta.env.VITE_API_URL as string | undefined) ||
  'https://bot-streaming-bot-sigma-apii.celuyv.easypanel.host'
).replace(/\/$/, '');

type ClientLink = {
  natv_username: string;
  whatsapp_jns: string | null;
  status: 'AUTOMATICO' | 'MANUAL' | 'PENDENTE';
  client_name?: string | null;
  plan_name?: string | null;
  plan_price?: number | null;
  screens?: number | null;
  exp_date?: string | null;
  notes?: string | null;
  auto_renew_alert?: boolean;
  custom_billing_id?: string | null;
  custom_billing_text?: string | null;
  updated_at: string;
};

type CustomBillingModel = {
  id: string;
  name: string;
  text: string;
};

type StageKey = '3d' | '0d' | '-1d' | '-3d' | '-7d';
type StatusFilter = 'em_dia' | 'vencendo' | 'vencidos' | 'pendentes' | 'todos';

type GestorSettings = {
  send_renewal_alerts: boolean;
  welcome_message: {
    enabled: boolean;
    text: string;
    image_url: string;
  };
  custom_billings: CustomBillingModel[];
  messages: Record<StageKey, { enabled: boolean; text: string }>;
};

const STAGE_LABELS: Record<StageKey, string> = {
  '3d': '3 dias antes do vencimento',
  '0d': 'No dia do vencimento',
  '-1d': '1 dia após vencer',
  '-3d': '3 dias após vencer',
  '-7d': '7 dias após vencer',
};

const DEFAULT_SETTINGS: GestorSettings = {
  send_renewal_alerts: false,
  welcome_message: {
    enabled: true,
    text: 'Pagamento confirmado, {nome}! 🎉 Seu {plano} ({telas} tela(s)) foi ativado automaticamente. Usuário: {usuario} · Vencimento: {vencimento}. Bom entretenimento!',
    image_url: '',
  },
  custom_billings: [],
  messages: {
    '3d': { enabled: true, text: '' },
    '0d': { enabled: true, text: '' },
    '-1d': { enabled: true, text: '' },
    '-3d': { enabled: true, text: '' },
    '-7d': { enabled: true, text: '' },
  },
};

function getExpInfo(raw?: string | null) {
  if (!raw) return { state: 'sem_data' as const, daysLeft: null as number | null, label: '' };
  const s = String(raw).trim();
  let date: Date | null = null;

  const brMatch = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (brMatch) {
    date = new Date(`${brMatch[3]}-${brMatch[2]}-${brMatch[1]}T23:59:59-03:00`);
  } else {
    const normalized = s.includes('T') ? s : s.replace(' ', 'T');
    const parsed = new Date(normalized);
    if (!Number.isNaN(parsed.getTime())) date = parsed;
  }

  if (!date || Number.isNaN(date.getTime())) {
    return { state: 'sem_data' as const, daysLeft: null, label: '' };
  }

  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const daysLeft = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  const label = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' }).format(date);

  if (diffMs < 0) return { state: 'vencido' as const, daysLeft, label };
  if (daysLeft <= 3) return { state: 'vencendo' as const, daysLeft, label };
  return { state: 'em_dia' as const, daysLeft, label };
}

function compressImageFile(file: File, maxWidth = 900, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler arquivo'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Imagem inválida'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas indisponível'));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function JoseGestorClientes() {
  const jose = useJose() as any;
  const [tab, setTab] = useState<'clientes' | 'mensagens' | 'importar'>('clientes');
  const [clients, setClients] = useState<ClientLink[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  // Edição de ficha do cliente
  const [editing, setEditing] = useState<ClientLink | null>(null);
  const [formPhone, setFormPhone] = useState('');
  const [formName, setFormName] = useState('');
  const [formPlan, setFormPlan] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formScreens, setFormScreens] = useState('1');
  const [formNotes, setFormNotes] = useState('');
  const [formAutoAlert, setFormAutoAlert] = useState(true);
  const [formBillingId, setFormBillingId] = useState('');
  const [formBillingText, setFormBillingText] = useState('');
  const [savingClient, setSavingClient] = useState(false);

  // Modal de cobrança imediata (com Pix opcional)
  const [charging, setCharging] = useState<ClientLink | null>(null);
  const [chargeText, setChargeText] = useState('');
  const [chargeAmount, setChargeAmount] = useState('20.00');
  const [chargeMonths, setChargeMonths] = useState('1');
  const [chargeScreens, setChargeScreens] = useState('1');
  const [chargeIncludePix, setChargeIncludePix] = useState(true);
  const [sendingCharge, setSendingCharge] = useState(false);

  // Configurações de mensagens & modelos personalizados
  const [provider, setProvider] = useState('native');
  const [settings, setSettings] = useState<GestorSettings>(DEFAULT_SETTINGS);
  const [savingSettings, setSavingSettings] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [newBillingName, setNewBillingName] = useState('');
  const [newBillingText, setNewBillingText] = useState('');

  // Importação de gestores externos
  const [importProvider, setImportProvider] = useState<'inove' | 'notifique'>('inove');
  const [importToken, setImportToken] = useState('');
  const [importWorkspace, setImportWorkspace] = useState('');
  const [importing, setImporting] = useState(false);

  const getToken = () =>
    jose?.token ||
    localStorage.getItem('jose_token') ||
    localStorage.getItem('token') ||
    '';

  async function loadGestorClients() {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/gestor/clientes`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) {
        const data = await res.json();
        setClients(data.clientes || []);
      }
    } catch {
      toast.error('Erro ao carregar dados do gestor.');
    } finally {
      setLoading(false);
    }
  }

  async function loadSettings() {
    try {
      const res = await fetch(`${API_URL}/api/gestor/settings`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) {
        const data = await res.json();
        setProvider(data.provider || 'native');
        if (data.settings) {
          setSettings({
            ...DEFAULT_SETTINGS,
            ...data.settings,
            custom_billings: Array.isArray(data.settings.custom_billings)
              ? data.settings.custom_billings
              : [],
            welcome_message: {
              ...DEFAULT_SETTINGS.welcome_message,
              ...(data.settings.welcome_message || {}),
            },
          });
        }
      }
    } catch {
      // ignora falha silenciosa
    }
  }

  useEffect(() => {
    void loadGestorClients();
    void loadSettings();
  }, []);

  async function runSync() {
    setSyncing(true);
    try {
      const res = await fetch(`${API_URL}/api/gestor/sincronizar`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message);
        void loadGestorClients();
      } else {
        toast.error(data.error || 'Erro na sincronização.');
      }
    } catch {
      toast.error('Erro ao conectar com o servidor.');
    } finally {
      setSyncing(false);
    }
  }

  function openEdit(c: ClientLink) {
    setEditing(c);
    setFormPhone(c.whatsapp_jns ? c.whatsapp_jns.replace('@s.whatsapp.net', '') : '');
    setFormName(c.client_name || '');
    setFormPlan(c.plan_name || 'Plano Mensal');
    setFormPrice(c.plan_price !== null && c.plan_price !== undefined ? String(c.plan_price) : '20.00');
    setFormScreens(String(c.screens || 1));
    setFormNotes(c.notes || '');
    setFormAutoAlert(c.auto_renew_alert !== false);
    setFormBillingId(c.custom_billing_id || '');
    setFormBillingText(c.custom_billing_text || '');
  }

  function openCharge(c: ClientLink) {
    setCharging(c);
    const assignedModel = settings.custom_billings.find((b) => b.id === c.custom_billing_id);
    const defaultText =
      c.custom_billing_text ||
      assignedModel?.text ||
      'Oi {nome}! Passando para enviar a renovação do seu {plano} ({usuario}) no valor de R$ {valor}. Vencimento: {vencimento}.';
    setChargeText(defaultText);
    setChargeAmount(c.plan_price ? String(c.plan_price) : '20.00');
    setChargeMonths('1');
    setChargeScreens(String(c.screens || 1));
    setChargeIncludePix(true);
  }

  async function saveClientEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSavingClient(true);
    try {
      const res = await fetch(`${API_URL}/api/gestor/cliente`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${getToken()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          natv_username: editing.natv_username,
          whatsapp: formPhone,
          client_name: formName,
          plan_name: formPlan,
          plan_price: formPrice,
          screens: Number(formScreens) || 1,
          notes: formNotes,
          auto_renew_alert: formAutoAlert,
          custom_billing_id: formBillingId || null,
          custom_billing_text: formBillingText.trim() || null,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || 'Cliente atualizado!');
        setEditing(null);
        void loadGestorClients();
      } else {
        toast.error(data.error || 'Erro ao salvar ficha.');
      }
    } catch {
      toast.error('Erro de conexão.');
    } finally {
      setSavingClient(false);
    }
  }

  async function sendManualCharge(e: React.FormEvent) {
    e.preventDefault();
    if (!charging) return;
    setSendingCharge(true);
    try {
      const res = await fetch(`${API_URL}/api/gestor/cobrar-cliente`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${getToken()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          natv_username: charging.natv_username,
          text: chargeText.trim(),
          include_pix: chargeIncludePix,
          months: Number(chargeMonths) || 1,
          screens: Number(chargeScreens) || 1,
          custom_amount: Number(String(chargeAmount).replace(',', '.')) || 20.0,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || 'Cobrança enviada!');
        setCharging(null);
      } else {
        toast.error(data.error || 'Erro ao enviar cobrança.');
      }
    } catch {
      toast.error('Erro de conexão ao enviar cobrança.');
    } finally {
      setSendingCharge(false);
    }
  }

  async function saveSettings(customSettings?: GestorSettings) {
    const payload = customSettings || settings;
    setSavingSettings(true);
    try {
      const res = await fetch(`${API_URL}/api/gestor/settings`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${getToken()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ settings: payload }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Configurações salvas!');
      } else {
        toast.error(data.error || 'Erro ao salvar configurações.');
      }
    } catch {
      toast.error('Erro de conexão.');
    } finally {
      setSavingSettings(false);
    }
  }

  async function addCustomBillingModel() {
    if (!newBillingName.trim() || !newBillingText.trim()) {
      toast.error('Preencha o nome e o texto do modelo de cobrança.');
      return;
    }
    const newModel: CustomBillingModel = {
      id: `cb_${Date.now()}`,
      name: newBillingName.trim(),
      text: newBillingText.trim(),
    };
    const nextSettings: GestorSettings = {
      ...settings,
      custom_billings: [...settings.custom_billings, newModel],
    };
    setSettings(nextSettings);
    setNewBillingName('');
    setNewBillingText('');
    await saveSettings(nextSettings);
  }

  async function removeCustomBillingModel(id: string) {
    const nextSettings: GestorSettings = {
      ...settings,
      custom_billings: settings.custom_billings.filter((b) => b.id !== id),
    };
    setSettings(nextSettings);
    await saveSettings(nextSettings);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const compressedBase64 = await compressImageFile(file, 900, 0.78);
      const res = await fetch(`${API_URL}/api/gestor/upload-image`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${getToken()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ image_base64: compressedBase64 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao enviar imagem.');

      const nextSettings: GestorSettings = {
        ...settings,
        welcome_message: { ...settings.welcome_message, image_url: data.image_url || data.url },
      };
      setSettings(nextSettings);
      await saveSettings(nextSettings);
      toast.success(`Imagem salva no VPS (${data.size_kb || '?'} KB)!`);
    } catch (err: any) {
      toast.error(err.message || 'Erro ao subir imagem.');
    } finally {
      setUploadingImg(false);
      e.target.value = '';
    }
  }

  async function handleRemoveImage() {
    try {
      await fetch(`${API_URL}/api/gestor/upload-image`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const nextSettings: GestorSettings = {
        ...settings,
        welcome_message: { ...settings.welcome_message, image_url: '' },
      };
      setSettings(nextSettings);
      await saveSettings(nextSettings);
      toast.success('Imagem removida.');
    } catch {
      toast.error('Erro ao remover imagem.');
    }
  }

  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    if (!importToken.trim()) {
      toast.error('Informe a API Key / Token do gestor.');
      return;
    }
    setImporting(true);
    try {
      const res = await fetch(`${API_URL}/api/gestor/importar`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${getToken()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          provider: importProvider,
          token: importToken.trim(),
          workspace_id: importWorkspace.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || 'Importação concluída!');
        setImportToken('');
        void loadGestorClients();
        setTab('clientes');
      } else {
        toast.error(data.error || 'Erro na importação.');
      }
    } catch {
      toast.error('Erro de conexão ao importar.');
    } finally {
      setImporting(false);
    }
  }

  const automaticos = clients.filter((c) => c.status !== 'PENDENTE').length;
  const pendentes = clients.filter((c) => c.status === 'PENDENTE').length;

  const counts = clients.reduce(
    (acc, c) => {
      const info = getExpInfo(c.exp_date);
      if (info.state === 'em_dia' || info.state === 'vencendo') acc.em_dia++;
      if (info.state === 'vencendo') acc.vencendo++;
      if (info.state === 'vencido') acc.vencidos++;
      if (c.status === 'PENDENTE' || !c.whatsapp_jns) acc.pendentes++;
      return acc;
    },
    { em_dia: 0, vencendo: 0, vencidos: 0, pendentes: 0 }
  );

  const filtered = clients.filter((c) => {
    const q = search.toLowerCase();
    const matchesSearch =
      c.natv_username.toLowerCase().includes(q) ||
      (c.client_name || '').toLowerCase().includes(q) ||
      (c.whatsapp_jns || '').toLowerCase().includes(q);
    if (!matchesSearch) return false;

    const info = getExpInfo(c.exp_date);
    if (statusFilter === 'em_dia') return info.state === 'em_dia' || info.state === 'vencendo';
    if (statusFilter === 'vencendo') return info.state === 'vencendo';
    if (statusFilter === 'vencidos') return info.state === 'vencido';
    if (statusFilter === 'pendentes') return c.status === 'PENDENTE' || !c.whatsapp_jns;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4 bg-card">
        <div>
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Users size={18} /> Sérgio Gestor
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            {counts.em_dia} em dia • {automaticos} vinculados • {pendentes} pendentes • Avisos:{' '}
            <strong>
              {provider === 'native' && settings.send_renewal_alerts ? 'ATIVOS' : 'DESATIVADOS'}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={tab === 'clientes' ? 'default' : 'outline'}
            className={tab === 'clientes' ? 'brand-button' : undefined}
            onClick={() => setTab('clientes')}
          >
            <Users size={14} /> Clientes
          </Button>
          <Button
            size="sm"
            variant={tab === 'mensagens' ? 'default' : 'outline'}
            className={tab === 'mensagens' ? 'brand-button' : undefined}
            onClick={() => setTab('mensagens')}
          >
            <MessageSquare size={14} /> Mensagens & Avisos
          </Button>
          <Button
            size="sm"
            variant={tab === 'importar' ? 'default' : 'outline'}
            className={tab === 'importar' ? 'brand-button' : undefined}
            onClick={() => setTab('importar')}
          >
            <Download size={14} /> Importar Gestor
          </Button>
        </div>
      </div>

      {tab === 'clientes' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Buscar por usuário, nome ou WhatsApp..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-md border bg-background pl-9 pr-3 py-2 text-sm"
              />
            </div>
            <Button onClick={runSync} disabled={syncing} className="brand-button gap-2">
              <RefreshCw size={15} className={syncing ? 'animate-spin' : ''} />
              {syncing ? 'Sincronizando...' : 'Sincronizar Clientes'}
            </Button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'em_dia', label: `Em dia (${counts.em_dia})` },
                { id: 'vencendo', label: `Vencendo 3d (${counts.vencendo})` },
                { id: 'vencidos', label: `Vencidos (${counts.vencidos})` },
                { id: 'pendentes', label: `Sem WhatsApp (${counts.pendentes})` },
                { id: 'todos', label: `Todos (${clients.length})` },
              ] as { id: StatusFilter; label: string }[]
            ).map((f) => (
              <Button
                key={f.id}
                size="sm"
                variant={statusFilter === f.id ? 'default' : 'outline'}
                className={`h-7 px-2.5 text-xs ${statusFilter === f.id ? 'brand-button' : ''}`}
                onClick={() => setStatusFilter(f.id)}
              >
                {f.label}
              </Button>
            ))}
          </div>

          {loading ? (
            <p className="text-sm text-muted-foreground">Carregando base do gestor...</p>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhum cliente encontrado neste filtro. Clique em "Sincronizar Clientes" ou altere o filtro acima.
            </p>
          ) : (
            <div className="space-y-2">
              {filtered.map((c) => {
                const hasCustomBilling = Boolean(c.custom_billing_id || c.custom_billing_text);
                const expInfo = getExpInfo(c.exp_date);
                return (
                  <div
                    key={c.natv_username}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 bg-card/50"
                  >
                    <div className="flex items-start gap-3">
                      {c.status === 'PENDENTE' ? (
                        <AlertCircle size={18} className="text-blue-600 mt-0.5" />
                      ) : (
                        <CheckCircle2 size={18} className="text-emerald-600 mt-0.5" />
                      )}
                      <div>
                        <p className="font-medium text-sm flex items-center gap-1.5 flex-wrap">
                          {c.client_name ? `${c.client_name} · ` : ''}
                          <span className="font-bold">{c.natv_username}</span>
                          {hasCustomBilling && (
                            <span className="inline-flex items-center gap-1 rounded bg-blue-50 border border-blue-200 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                              <Sparkles size={10} /> Cobrança Exclusiva
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {c.whatsapp_jns
                            ? `WhatsApp: ${c.whatsapp_jns.replace('@s.whatsapp.net', '')}`
                            : 'Sem WhatsApp vinculado'}
                          {c.plan_name ? ` • ${c.plan_name}` : ''}
                          {c.plan_price ? ` (R$ ${Number(c.plan_price).toFixed(2).replace('.', ',')})` : ''}
                          {c.screens ? ` • ${c.screens} tela(s)` : ''}
                          {expInfo.label ? ` • Vence: ${expInfo.label}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {c.auto_renew_alert === false ? (
                        <span title="Avisos pausados para este cliente" className="text-muted-foreground">
                          <BellOff size={15} />
                        </span>
                      ) : (
                        <span title="Avisos ativos" className="text-emerald-600">
                          <Bell size={15} />
                        </span>
                      )}
                      {c.whatsapp_jns && (
                        <Button
                          size="sm"
                          variant="default"
                          className="brand-button gap-1"
                          onClick={() => openCharge(c)}
                        >
                          <Send size={13} /> Cobrar
                        </Button>
                      )}
                      <Button size="sm" variant="outline" onClick={() => openEdit(c)} className="gap-1">
                        <Edit3 size={13} /> Editar
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'mensagens' && (
        <div className="space-y-4">
          {/* Modelos de Cobrança Personalizada */}
          <div className="rounded-lg border p-4 bg-card space-y-3">
            <div>
              <p className="font-semibold text-sm flex items-center gap-1.5">
                <Sparkles size={15} className="text-blue-600" /> Modelos de Cobrança Personalizada
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Crie cobranças personalizadas e designe exclusivamente para os clientes que desejar na ficha de cada um.
              </p>
            </div>

            {settings.custom_billings.length > 0 && (
              <div className="space-y-2">
                {settings.custom_billings.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-start justify-between gap-2 rounded-md border bg-background/60 p-2.5"
                  >
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold">{b.name}</p>
                      <p className="text-xs text-muted-foreground whitespace-pre-wrap">{b.text}</p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => void removeCustomBillingModel(b.id)}
                      className="text-rose-600 hover:text-rose-700 h-7 px-2"
                    >
                      <Trash2 size={13} />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2 border-t pt-3">
              <input
                type="text"
                placeholder="Nome do modelo (ex: VIP Desconto, 2 Telas Família, Atrasado Especial)"
                value={newBillingName}
                onChange={(e) => setNewBillingName(e.target.value)}
                className="w-full rounded-md border bg-background px-3 py-1.5 text-xs"
              />
              <textarea
                rows={2}
                placeholder="Texto da cobrança usando {nome}, {usuario}, {vencimento}, {plano}, {valor}, {telas}"
                value={newBillingText}
                onChange={(e) => setNewBillingText(e.target.value)}
                className="w-full rounded-md border bg-background px-3 py-2 text-xs"
              />
              <Button type="button" size="sm" className="brand-button gap-1.5" onClick={() => void addCustomBillingModel()}>
                <Plus size={14} /> Adicionar Modelo
              </Button>
            </div>
          </div>

          {/* Bloco de Mensagem de Venda / Renovação com Imagem */}
          <div className="rounded-lg border p-4 bg-card space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-sm">Mensagem de Venda / Renovação Confirmada</p>
                <p className="text-xs text-muted-foreground">
                  Enviada automaticamente quando o Pix é aprovado e o plano é ativado ou renovado.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.welcome_message.enabled}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    welcome_message: { ...prev.welcome_message, enabled: e.target.checked },
                  }))
                }
                className="h-5 w-5 accent-blue-600 cursor-pointer"
              />
            </div>

            <textarea
              rows={3}
              value={settings.welcome_message.text}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  welcome_message: { ...prev.welcome_message, text: e.target.value },
                }))
              }
              className="w-full rounded-md border bg-background px-3 py-2 text-xs"
            />

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer hover:bg-accent">
                <ImagePlus size={14} />
                {uploadingImg ? 'Comprimindo e enviando...' : 'Subir imagem (leve no VPS)'}
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingImg}
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>

              {settings.welcome_message.image_url && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={handleRemoveImage}
                  className="text-rose-600 hover:text-rose-700 gap-1 text-xs"
                >
                  <Trash2 size={13} /> Remover imagem
                </Button>
              )}
            </div>

            {settings.welcome_message.image_url && (
              <div className="pt-1">
                <img
                  src={settings.welcome_message.image_url}
                  alt="Preview da imagem de confirmação"
                  className="max-h-40 rounded-lg border object-cover"
                />
              </div>
            )}
          </div>

          {provider !== 'native' && (
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">
              Você está usando o gestor externo (<strong>{provider.toUpperCase()}</strong>). Enquanto ele estiver ativo na aba <strong>Gestor</strong>, o Sérgio Suporte não envia avisos de vencimento para evitar duplicidade.
            </div>
          )}

          <div className="rounded-lg border p-4 bg-card flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-sm">Enviar avisos de vencimento pelo Sérgio Suporte</p>
              <p className="text-xs text-muted-foreground">
                Ative apenas se quiser que o Sérgio Gestor faça as cobranças automáticas no WhatsApp de Suporte.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.send_renewal_alerts}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, send_renewal_alerts: e.target.checked }))
              }
              className="h-5 w-5 accent-blue-600 cursor-pointer"
            />
          </div>

          <div className="rounded-lg border p-4 bg-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                Variáveis: <code>{'{nome}'}</code>, <code>{'{usuario}'}</code>,{' '}
                <code>{'{vencimento}'}</code>, <code>{'{plano}'}</code>, <code>{'{valor}'}</code>,{' '}
                <code>{'{telas}'}</code>
              </p>
              <Button size="sm" className="brand-button gap-1.5" onClick={() => void saveSettings()} disabled={savingSettings}>
                <Save size={14} /> {savingSettings ? 'Salvando...' : 'Salvar Mensagens'}
              </Button>
            </div>

            {(['3d', '0d', '-1d', '-3d', '-7d'] as StageKey[]).map((key) => (
              <div key={key} className="space-y-1.5 border-t pt-3">
                <label className="flex items-center justify-between text-xs font-semibold">
                  <span>{STAGE_LABELS[key]}</span>
                  <span className="flex items-center gap-1.5 font-normal text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={settings.messages[key]?.enabled ?? true}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          messages: {
                            ...prev.messages,
                            [key]: { ...prev.messages[key], enabled: e.target.checked },
                          },
                        }))
                      }
                      className="accent-blue-600"
                    />
                    Ativo
                  </span>
                </label>
                <textarea
                  rows={2}
                  value={settings.messages[key]?.text || ''}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      messages: {
                        ...prev.messages,
                        [key]: { ...prev.messages[key], text: e.target.value },
                      },
                    }))
                  }
                  className="w-full rounded-md border bg-background px-3 py-2 text-xs"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'importar' && (
        <form onSubmit={handleImport} className="rounded-lg border p-4 bg-card space-y-4">
          <div>
            <h3 className="text-sm font-semibold">Importar clientes sem duplicidade</h3>
            <p className="text-xs text-muted-foreground mt-1">
              O Sérgio lê sua base do Gestor Inove ou Notifique e cruza automaticamente com seus clientes do Sigma (por usuário e telefone) para trazer nomes, WhatsApps, planos e valores sem duplicar nada.
            </p>
          </div>

          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant={importProvider === 'inove' ? 'default' : 'outline'}
              className={importProvider === 'inove' ? 'brand-button' : undefined}
              onClick={() => setImportProvider('inove')}
            >
              Gestor Inove
            </Button>
            <Button
              type="button"
              size="sm"
              variant={importProvider === 'notifique' ? 'default' : 'outline'}
              className={importProvider === 'notifique' ? 'brand-button' : undefined}
              onClick={() => setImportProvider('notifique')}
            >
              Gestor Notifique
            </Button>
          </div>

          {importProvider === 'inove' && (
            <div>
              <label className="text-xs font-medium block mb-1">Workspace ID (Inove)</label>
              <input
                type="text"
                required
                placeholder="Cole o Workspace ID ou URL do Inove"
                value={importWorkspace}
                onChange={(e) => setImportWorkspace(e.target.value)}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
          )}

          <div>
            <label className="text-xs font-medium block mb-1">
              API Key / Token ({importProvider === 'inove' ? 'Inove' : 'Notifique'})
            </label>
            <input
              type="password"
              required
              placeholder="Cole sua chave de API"
              value={importToken}
              onChange={(e) => setImportToken(e.target.value)}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>

          <Button type="submit" disabled={importing} className="brand-button gap-2">
            <Download size={15} />
            {importing ? 'Importando e cruzando com Sigma...' : 'Importar e Cruzar Clientes'}
          </Button>
        </form>
      )}

      {/* Modal: Editar Cliente + Designar Cobrança Exclusiva */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={saveClientEdit}
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl border bg-card p-5 space-y-3"
          >
            <h3 className="text-base font-semibold">Editar Cliente · {editing.natv_username}</h3>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Nome</label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full rounded border bg-background px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">WhatsApp</label>
                <input
                  type="text"
                  placeholder="51999998888"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  className="w-full rounded border bg-background px-2.5 py-1.5 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Plano</label>
                <input
                  type="text"
                  value={formPlan}
                  onChange={(e) => setFormPlan(e.target.value)}
                  className="w-full rounded border bg-background px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Valor (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={formPrice}
                  onChange={(e) => setFormPrice(e.target.value)}
                  className="w-full rounded border bg-background px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Telas</label>
                <input
                  type="number"
                  min={1}
                  max={4}
                  value={formScreens}
                  onChange={(e) => setFormScreens(e.target.value)}
                  className="w-full rounded border bg-background px-2.5 py-1.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-muted-foreground block mb-1">
                Modelo de Cobrança Exclusivo (opcional)
              </label>
              <select
                value={formBillingId}
                onChange={(e) => setFormBillingId(e.target.value)}
                className="w-full rounded border bg-background px-2.5 py-1.5 text-sm"
              >
                <option value="">Usar mensagem padrão do gestor</option>
                {settings.custom_billings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-muted-foreground block mb-1">
                Texto Exclusivo só para este cliente (sobrepõe o modelo)
              </label>
              <textarea
                rows={2}
                placeholder="Deixe vazio para usar o modelo acima ou o padrão..."
                value={formBillingText}
                onChange={(e) => setFormBillingText(e.target.value)}
                className="w-full rounded border bg-background px-2.5 py-1.5 text-xs"
              />
            </div>

            <div>
              <label className="text-xs text-muted-foreground block mb-1">Observações</label>
              <textarea
                rows={2}
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                className="w-full rounded border bg-background px-2.5 py-1.5 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={formAutoAlert}
                onChange={(e) => setFormAutoAlert(e.target.checked)}
                className="accent-blue-600"
              />
              Enviar avisos automáticos de vencimento para este cliente
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                Cancelar
              </Button>
              <Button type="submit" className="brand-button" disabled={savingClient}>
                {savingClient ? 'Salvando...' : 'Salvar ficha'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Cobrar Cliente Agora (com Pix 1-clique) */}
      {charging && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={sendManualCharge}
            className="w-full max-w-md rounded-xl border bg-card p-5 space-y-3"
          >
            <h3 className="text-base font-semibold">
              Cobrar agora · {charging.client_name || charging.natv_username}
            </h3>

            {settings.custom_billings.length > 0 && (
              <div>
                <label className="text-xs text-muted-foreground block mb-1">
                  Carregar modelo salvo
                </label>
                <select
                  onChange={(e) => {
                    const m = settings.custom_billings.find((b) => b.id === e.target.value);
                    if (m) setChargeText(m.text);
                  }}
                  defaultValue=""
                  className="w-full rounded border bg-background px-2.5 py-1.5 text-xs"
                >
                  <option value="">Selecionar modelo...</option>
                  {settings.custom_billings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="text-xs text-muted-foreground block mb-1">Mensagem</label>
              <textarea
                rows={3}
                required
                value={chargeText}
                onChange={(e) => setChargeText(e.target.value)}
                className="w-full rounded border bg-background px-2.5 py-1.5 text-xs"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Valor (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={chargeAmount}
                  onChange={(e) => setChargeAmount(e.target.value)}
                  className="w-full rounded border bg-background px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Meses</label>
                <select
                  value={chargeMonths}
                  onChange={(e) => setChargeMonths(e.target.value)}
                  className="w-full rounded border bg-background px-2.5 py-1.5 text-sm"
                >
                  <option value="1">1 mês</option>
                  <option value="3">3 meses</option>
                  <option value="6">6 meses</option>
                  <option value="12">12 meses</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Telas</label>
                <input
                  type="number"
                  min={1}
                  max={4}
                  value={chargeScreens}
                  onChange={(e) => setChargeScreens(e.target.value)}
                  className="w-full rounded border bg-background px-2.5 py-1.5 text-sm"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={chargeIncludePix}
                onChange={(e) => setChargeIncludePix(e.target.checked)}
                className="accent-blue-600"
              />
              Gerar e anexar link Pix 1-clique (ativação automática)
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setCharging(null)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={sendingCharge} className="brand-button gap-1.5">
                <Send size={14} /> {sendingCharge ? 'Enviando...' : 'Enviar Cobrança'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}