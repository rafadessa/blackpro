import { useState, useEffect, useRef } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import {
  Send,
  MessageSquare,
  FlaskConical,
  ShoppingBag,
  TrendingUp,
  Save,
  Loader2,
  Bot,
  DollarSign,
  Radio,
  Settings2,
  Grid2X2,
  Users,
  SlidersHorizontal,
  ArrowUpRight,
  CheckCircle2,
  Tag,
  Target,
  Mic,
  Square,
  Upload,
  Trash2,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import { JoseShell } from '@/components/jose-shell';
import { PageHeading, EmptyState, ConversationRow } from '@/components/jose-common';
import { Button } from '@/components/ui/button';
import { useJose } from '@/components/jose-provider';
import { JoseNovidades } from '@/components/jose-novidades';
import { JoseGestorClientes } from '@/components/jose-gestor';
import { JoseActivations } from '@/components/jose-activations';
import { JoseResellers } from '@/components/jose-resellers';
import { JoseAds } from '@/components/jose-ads';
import { joseHead } from '@/lib/jose-head';

const API_BASE = (
  (import.meta.env.VITE_API_URL as string | undefined) ||
  'https://bot-streaming-bot-sigma-apii.celuyv.easypanel.host'
).replace(/\/$/, '');

const labels: Record<string, string> = {
  ativacoes: 'Ativações',
  leads: 'Leads',
  revendedores: 'Revendedores',
  'follow-up': 'Follow-Up',
  ads: 'Ads',
  tutorial: 'Tutorial',
  personalizacoes: 'Personalizações',
  novidades: 'Novidades',
  'gestor-jose': 'Gestor Sérgio',
};

type LeadStats = {
  conversations_today: number;
  tests_today: number;
  sales_today: number;
  conversion_rate: number;
};

type CustomPrices = {
  1: { 1: number; 3: number; 6: number; 12: number };
  2: { 1: number; 3: number; 6: number; 12?: number };
  3: { 1: number; 3: number; 6: number };
  4: { 1: number };
};

type PromoPrices = {
  1: { 1: string; 3: string; 6: string; 12: string };
  2: { 1: string; 3: string; 6: string; 12: string };
  3: { 1: string; 3: string; 6: string };
  4: { 1: string };
};

type FollowupAudience =
  | 'all_non_active'
  | 'tested_only'
  | 'not_tested_only'
  | 'app_only'
  | 'disabled';

type RecoveryAudience =
  | 'all_non_active'
  | 'tested_only'
  | 'not_tested_only'
  | 'app_only';

type AudioVoice = 'male' | 'female';
type AudioSlotType = 'tested' | 'not_tested';

type ServerAudioInfo = {
  filename: string;
  url: string;
} | null;

type DraftRecording = {
  blob: Blob;
  url: string;
  ext: string;
};

const DEFAULT_PRICES: CustomPrices = {
  1: { 1: 20.0, 3: 60.0, 6: 120.0, 12: 200.0 },
  2: { 1: 35.0, 3: 110.0, 6: 180.0 },
  3: { 1: 50.0, 3: 150.0, 6: 300.0 },
  4: { 1: 60.0 },
};

const EMPTY_PROMO_PRICES: PromoPrices = {
  1: { 1: '', 3: '', 6: '', 12: '' },
  2: { 1: '', 3: '', 6: '', 12: '' },
  3: { 1: '', 3: '', 6: '' },
  4: { 1: '' },
};

const FOLLOWUP_AUDIENCE_OPTIONS: {
  value: FollowupAudience;
  label: string;
  description: string;
}[] = [
  {
    value: 'all_non_active',
    label: 'Todos que não assinaram',
    description: 'Chama tanto quem fez teste quanto quem ainda não chegou a testar.',
  },
  {
    value: 'tested_only',
    label: 'Só quem já fez teste',
    description: 'Foca apenas nos clientes que já testaram o sinal e ainda não fecharam.',
  },
  {
    value: 'not_tested_only',
    label: 'Só quem ainda não testou',
    description: 'Resgata leads que chamaram no WhatsApp mas não geraram teste.',
  },
  {
    value: 'app_only',
    label: 'Só quem escolheu app sem testar',
    description: 'Ajuda quem recebeu a indicação do aplicativo e travou na instalação.',
  },
  {
    value: 'disabled',
    label: 'Pausar follow-up automático',
    description: 'Desliga temporariamente os disparos automáticos de remarketing.',
  },
];

const RECOVERY_AUDIENCE_OPTIONS: {
  value: RecoveryAudience;
  label: string;
}[] = [
  { value: 'all_non_active', label: 'Todos que não assinaram' },
  { value: 'tested_only', label: 'Só quem já testou' },
  { value: 'not_tested_only', label: 'Só quem não testou' },
  { value: 'app_only', label: 'Escolheu app sem testar' },
];

function mapPricesFromApi(raw: any): CustomPrices {
  const n = (v: any, fallback: number) => {
    if (v === '' || v === null || v === undefined) return fallback;
    const parsed = Number(String(v).replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : fallback;
  };
  return {
    1: {
      1: n(raw?.[1]?.[1], DEFAULT_PRICES[1][1]),
      3: n(raw?.[1]?.[3], DEFAULT_PRICES[1][3]),
      6: n(raw?.[1]?.[6], DEFAULT_PRICES[1][6]),
      12: n(raw?.[1]?.[12], DEFAULT_PRICES[1][12]),
    },
    2: {
      1: n(raw?.[2]?.[1], DEFAULT_PRICES[2][1]),
      3: n(raw?.[2]?.[3], DEFAULT_PRICES[2][3]),
      6: n(raw?.[2]?.[6], DEFAULT_PRICES[2][6]),
      ...(raw?.[2]?.[12] !== undefined && raw?.[2]?.[12] !== null && raw?.[2]?.[12] !== ''
        ? { 12: n(raw?.[2]?.[12], 0) }
        : {}),
    },
    3: {
      1: n(raw?.[3]?.[1], DEFAULT_PRICES[3][1]),
      3: n(raw?.[3]?.[3], DEFAULT_PRICES[3][3]),
      6: n(raw?.[3]?.[6], DEFAULT_PRICES[3][6]),
    },
    4: {
      1: n(raw?.[4]?.[1], DEFAULT_PRICES[4][1]),
    },
  };
}

function mapPromoFromApi(raw: any): PromoPrices {
  const s = (v: any) => (v !== null && v !== undefined && v !== '' ? String(v) : '');
  return {
    1: {
      1: s(raw?.[1]?.[1]),
      3: s(raw?.[1]?.[3]),
      6: s(raw?.[1]?.[6]),
      12: s(raw?.[1]?.[12]),
    },
    2: {
      1: s(raw?.[2]?.[1]),
      3: s(raw?.[2]?.[3]),
      6: s(raw?.[2]?.[6]),
      12: s(raw?.[2]?.[12]),
    },
    3: {
      1: s(raw?.[3]?.[1]),
      3: s(raw?.[3]?.[3]),
      6: s(raw?.[3]?.[6]),
    },
    4: { 1: s(raw?.[4]?.[1]) },
  };
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo de áudio.'));
    reader.readAsDataURL(blob);
  });
}

function pickRecorderMime(): { mimeType?: string; ext: string } {
  if (typeof MediaRecorder === 'undefined') return { ext: 'webm' };
  const candidates = [
    { mimeType: 'audio/ogg;codecs=opus', ext: 'ogg' },
    { mimeType: 'audio/webm;codecs=opus', ext: 'webm' },
    { mimeType: 'audio/webm', ext: 'webm' },
    { mimeType: 'audio/mp4', ext: 'm4a' },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
  }
  return { ext: 'webm' };
}

const TUTORIAL_STEPS = [
  {
    step: 1,
    title: 'Conecte o WhatsApp de Vendas e o de Suporte',
    description:
      'Acesse a aba Canais, gere o QR Code e escaneie com o WhatsApp de Vendas (atendimento, logos, testes de 1h e Pix). Conecte também o de Suporte se tiver um segundo número para clientes ativos.',
    to: '/canais' as const,
    cta: 'Abrir Canais',
    icon: Radio,
  },
  {
    step: 2,
    title: 'Configure Mercado Pago, WhatsApp Humano e Gestor Externo',
    description:
      'Na aba Gestor, cole seu Access Token do Mercado Pago (para gerar Pix e ativar no Sigma sozinho) e cadastre seu WhatsApp humano para receber alertas de vendas, MAC do HD Player, pedidos de atendente e aviso automático quando seus créditos Sigma chegarem a 3. Se usa Notifique ou Inove, conecte aqui para sincronizar sem duplicar.',
    to: '/gestor' as const,
    cta: 'Abrir Gestor',
    icon: Settings2,
  },
  {
    step: 3,
    title: 'Apps, Logos e Domínio do HD Player',
    description:
      'Em Apps & Logos, defina a ordem dos aplicativos para Samsung, LG, Roku e Android/TV Box. No final da página, escolha o domínio/host padrão ou cadastre o seu domínio personalizado.',
    to: '/apps' as const,
    cta: 'Abrir Apps & Logos',
    icon: Grid2X2,
  },
  {
    step: 4,
    title: 'Defina o nome do assistente, preços e promoções',
    description:
      'Em Personalizações, escolha o nome do assistente (ex.: Sérgio, Ana, Carlos), a voz ou grave seu próprio áudio de remarketing, ajuste os valores de 1 a 4 telas e ative o Modo Promocional sempre que quiser destacar descontos nas conversas, no follow-up e no Pix.',
    to: '/operacao/$section' as const,
    params: { section: 'personalizacoes' },
    cta: 'Abrir Personalizações',
    icon: SlidersHorizontal,
  },
  {
    step: 5,
    title: 'Sincronize seus clientes no Gestor Sérgio',
    description:
      'No Gestor Sérgio, clique em Sincronizar para puxar sua base ativa do Sigma ou do Notifique (ou importe sem duplicar). Configure a mensagem de boas-vindas com imagem e os avisos automáticos de vencimento via Pix.',
    to: '/operacao/$section' as const,
    params: { section: 'gestor-jose' },
    cta: 'Abrir Gestor Sérgio',
    icon: Users,
  },
  {
    step: 6,
    title: 'Configure o Follow-Up e Recuperação',
    description:
      'Em Follow-Up, escolha o público do remarketing automático (todos, só quem testou, só quem não testou ou quem escolheu app sem testar) e use a Tentativa de Recuperação para disparar para até 40 contatos com pausa segura.',
    to: '/operacao/$section' as const,
    params: { section: 'follow-up' },
    cta: 'Abrir Follow-Up',
    icon: Target,
  },
  {
    step: 7,
    title: 'Conecte o Meta Pixel (CAPI) para seus anúncios',
    description:
      'Na aba Ads, informe seu Pixel ID e Token CAPI para o Sérgio enviar automaticamente os eventos de Lead, Teste Iniciado (StartTrial) e Venda Confirmada (Purchase) com valor real direto para o Meta Ads.',
    to: '/operacao/$section' as const,
    params: { section: 'ads' },
    cta: 'Abrir Ads',
    icon: TrendingUp,
  },
  {
    step: 8,
    title: 'Acompanhe tudo ao vivo em Conversas',
    description:
      'Em Conversas você acompanha os atendimentos em tempo real, gera testes manuais ou adiciona dias de cortesia. No Suporte, se você responder pelo celular ou painel, a IA pausa automaticamente para você assumir.',
    to: '/conversas' as const,
    cta: 'Abrir Conversas',
    icon: MessageSquare,
  },
];

export const Route = createFileRoute('/_authenticated/operacao/$section')({
  head: ({ params }) =>
    joseHead(
      labels[params.section] ?? 'Operação',
      `Acompanhe ${labels[params.section] ?? 'sua operação'} no Sérgio.`
    ),
  component: Operation,
});

function Operation() {
  const { section } = Route.useParams();
  const { conversations, demo, token } = useJose();
  const [recovering, setRecovering] = useState(false);
  const [recoveryMsg, setRecoveryMsg] = useState('');
  const [customMessage, setCustomMessage] = useState('');
  const [recoveryAudience, setRecoveryAudience] = useState<RecoveryAudience>('all_non_active');
  const [leadStats, setLeadStats] = useState<LeadStats>({
    conversations_today: 0,
    tests_today: 0,
    sales_today: 0,
    conversion_rate: 0,
  });

  // Estados da aba Personalizações (+ Voz do Áudio + Preços Promocionais)
  const [botName, setBotName] = useState('Sérgio');
  const [audioVoice, setAudioVoice] = useState<AudioVoice>('male');
  const [prices, setPrices] = useState<CustomPrices>(DEFAULT_PRICES);
  const [promoActive, setPromoActive] = useState(false);
  const [promoPrices, setPromoPrices] = useState<PromoPrices>(EMPTY_PROMO_PRICES);
  const [loadingCustom, setLoadingCustom] = useState(false);
  const [savingCustom, setSavingCustom] = useState(false);

  // Estados dos Áudios Próprios de Remarketing (Gravação + Upload + Player)
  const [serverAudios, setServerAudios] = useState<Record<AudioSlotType, ServerAudioInfo>>({
    tested: null,
    not_tested: null,
  });
  const [audioCacheBust, setAudioCacheBust] = useState<number>(Date.now());
  const [recordingSlot, setRecordingSlot] = useState<AudioSlotType | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [drafts, setDrafts] = useState<Record<AudioSlotType, DraftRecording | null>>({
    tested: null,
    not_tested: null,
  });
  const [uploadingAudioSlot, setUploadingAudioSlot] = useState<AudioSlotType | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Estados da aba Follow-up (Público-alvo)
  const [followupAudience, setFollowupAudience] = useState<FollowupAudience>('all_non_active');
  const [loadingFollowup, setLoadingFollowup] = useState(false);
  const [savingFollowup, setSavingFollowup] = useState(false);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  async function refreshServerAudios(authToken: string) {
    try {
      const res = await fetch(`${API_BASE}/api/followup/audios`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      setServerAudios({
        tested: data.tested || null,
        not_tested: data.not_tested || null,
      });
      setAudioCacheBust(Date.now());
    } catch {
      // silencioso
    }
  }

  useEffect(() => {
    if (section !== 'leads' || !token || demo) return;
    let active = true;

    async function fetchStats() {
      try {
        const res = await fetch(`${API_BASE}/api/leads/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (active) {
          setLeadStats({
            conversations_today: Number(data.conversations_today || 0),
            tests_today: Number(data.tests_today || 0),
            sales_today: Number(data.sales_today || 0),
            conversion_rate: Number(data.conversion_rate || 0),
          });
        }
      } catch {
        // mantém valores atuais em caso de falha temporária
      }
    }

    void fetchStats();
    return () => {
      active = false;
    };
  }, [section, token, demo]);

  useEffect(() => {
    if (section !== 'personalizacoes' || !token || demo) return;
    let active = true;
    setLoadingCustom(true);

    async function fetchCustomizations() {
      try {
        const [customRes, audiosRes] = await Promise.all([
          fetch(`${API_BASE}/api/reseller/customizations`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${API_BASE}/api/followup/audios`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (customRes.ok && active) {
          const data = await customRes.json();
          if (data.bot_name) setBotName(data.bot_name);
          if (data.prices) setPrices(mapPricesFromApi(data.prices));
          setPromoActive(Boolean(data.promo_active));
          if (data.promo_prices) setPromoPrices(mapPromoFromApi(data.promo_prices));
          const voice = data?.followup_settings?.audio_voice;
          if (voice === 'female' || voice === 'male') setAudioVoice(voice);
        }

        if (audiosRes.ok && active) {
          const audioData = await audiosRes.json();
          setServerAudios({
            tested: audioData.tested || null,
            not_tested: audioData.not_tested || null,
          });
          setAudioCacheBust(Date.now());
        }
      } catch {
        if (active) toast.error('Erro ao carregar personalizações.');
      } finally {
        if (active) setLoadingCustom(false);
      }
    }

    void fetchCustomizations();
    return () => {
      active = false;
    };
  }, [section, token, demo]);

  useEffect(() => {
    if (section !== 'follow-up' || !token || demo) return;
    let active = true;
    setLoadingFollowup(true);

    async function fetchFollowupSettings() {
      try {
        const res = await fetch(`${API_BASE}/api/reseller/followup-settings`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        const audience = data?.settings?.audience as FollowupAudience | undefined;
        const voice = data?.settings?.audio_voice;
        if (active) {
          if (audience) setFollowupAudience(audience);
          if (voice === 'female' || voice === 'male') setAudioVoice(voice);
        }
      } catch {
        if (active) toast.error('Erro ao carregar configurações de follow-up.');
      } finally {
        if (active) setLoadingFollowup(false);
      }
    }

    void fetchFollowupSettings();
    return () => {
      active = false;
    };
  }, [section, token, demo]);

  async function startRecording(slot: AudioSlotType) {
    if (demo) {
      toast.info('Modo demonstração: gravação desativada.');
      return;
    }
    if (recordingSlot) return;

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      toast.error('Seu navegador não suporta gravação direta. Use o botão Enviar arquivo.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const { mimeType, ext } = pickRecorderMime();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      mediaStreamRef.current = stream;
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;

        const blob = new Blob(chunksRef.current, { type: mimeType || 'audio/webm' });
        if (blob.size < 500) {
          toast.error('Áudio muito curto. Tente gravar novamente.');
          setRecordingSlot(null);
          setRecordingSeconds(0);
          return;
        }

        const previewUrl = URL.createObjectURL(blob);
        setDrafts((prev) => {
          if (prev[slot]?.url) URL.revokeObjectURL(prev[slot]!.url);
          return { ...prev, [slot]: { blob, url: previewUrl, ext } };
        });
        setRecordingSlot(null);
        setRecordingSeconds(0);
      };

      recorder.start();
      setRecordingSlot(slot);
      setRecordingSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch {
      toast.error('Permissão do microfone negada. Libere o microfone no navegador e tente de novo.');
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  }

  function discardDraft(slot: AudioSlotType) {
    setDrafts((prev) => {
      if (prev[slot]?.url) URL.revokeObjectURL(prev[slot]!.url);
      return { ...prev, [slot]: null };
    });
  }

  async function uploadAudioBlob(slot: AudioSlotType, blob: Blob, ext: string) {
    if (demo) {
      toast.info('Modo demonstração: alterações não são salvas.');
      return;
    }
    if (!token) {
      toast.error('Faça login novamente para salvar.');
      return;
    }

    setUploadingAudioSlot(slot);
    try {
      const base64 = await blobToBase64(blob);
      const res = await fetch(`${API_BASE}/api/followup/audios`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: slot,
          audio_base64: base64,
          ext,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        discardDraft(slot);
        await refreshServerAudios(token);
        toast.success('Seu áudio próprio foi salvo! O Sérgio já vai usar ele no remarketing.');
      } else {
        toast.error(data.error || 'Erro ao salvar áudio no servidor.');
      }
    } catch {
      toast.error('Erro de conexão ao enviar o áudio.');
    } finally {
      setUploadingAudioSlot(null);
    }
  }

  async function handleFileSelect(slot: AudioSlotType, file: File | null) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Áudio muito pesado (máx. 5 MB).');
      return;
    }
    const rawExt = file.name.split('.').pop()?.toLowerCase() || 'mp3';
    const ext = ['mp3', 'ogg', 'webm', 'm4a'].includes(rawExt) ? rawExt : 'mp3';
    await uploadAudioBlob(slot, file, ext);
  }

  async function resetToDefaultAudio(slot: AudioSlotType) {
    if (!token || demo) return;
    setUploadingAudioSlot(slot);
    try {
      const res = await fetch(`${API_BASE}/api/followup/audios/${slot}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        await refreshServerAudios(token);
        toast.success('Áudio próprio removido. Voltando para a voz padrão.');
      } else {
        toast.error('Erro ao restaurar voz padrão.');
      }
    } catch {
      toast.error('Erro de conexão ao restaurar áudio.');
    } finally {
      setUploadingAudioSlot(null);
    }
  }

  function updatePrice(
    screens: 1 | 2 | 3 | 4,
    months: 1 | 3 | 6 | 12,
    rawValue: string
  ) {
    const parsed = Number(rawValue.replace(',', '.'));
    setPrices((prev) => ({
      ...prev,
      [screens]: {
        ...prev[screens],
        [months]: Number.isNaN(parsed) ? 0 : parsed,
      },
    }));
  }

  function updatePromoPrice(
    screens: 1 | 2 | 3 | 4,
    months: 1 | 3 | 6 | 12,
    rawValue: string
  ) {
    setPromoPrices((prev) => ({
      ...prev,
      [screens]: {
        ...prev[screens],
        [months]: rawValue,
      },
    }));
  }

  async function saveCustomizations() {
    if (demo) {
      toast.info('Modo demonstração: alterações não são salvas.');
      return;
    }
    if (!token) {
      toast.error('Faça login novamente para salvar.');
      return;
    }

    setSavingCustom(true);
    try {
      const res = await fetch(`${API_BASE}/api/reseller/customizations`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          bot_name: botName.trim() || 'Sérgio',
          audio_voice: audioVoice,
          prices,
          promo_active: promoActive,
          promo_prices: promoPrices,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        await refreshServerAudios(token);
        toast.success(
          promoActive
            ? 'Personalizações e valores promocionais salvos!'
            : 'Personalizações salvas! O assistente já está atualizado.'
        );
      } else {
        toast.error(data.error || 'Erro ao salvar personalizações.');
      }
    } catch {
      toast.error('Erro de conexão ao salvar.');
    } finally {
      setSavingCustom(false);
    }
  }

  async function saveFollowupSettings() {
    if (demo) {
      toast.info('Modo demonstração: alterações não são salvas.');
      return;
    }
    if (!token) {
      toast.error('Faça login novamente para salvar.');
      return;
    }

    setSavingFollowup(true);
    try {
      const res = await fetch(`${API_BASE}/api/reseller/followup-settings`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          settings: {
            enabled: followupAudience !== 'disabled',
            audience: followupAudience,
            audio_voice: audioVoice,
          },
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Público do follow-up automático atualizado!');
      } else {
        toast.error(data.error || 'Erro ao salvar configuração do follow-up.');
      }
    } catch {
      toast.error('Erro de conexão ao salvar.');
    } finally {
      setSavingFollowup(false);
    }
  }

  const filtered = conversations.filter((chat) =>
    section === 'leads'
      ? chat.stage === 'LEAD'
      : section === 'follow-up'
      ? chat.ai_paused
      : false
  );

  async function handleRecoveryBlast() {
    if (demo) {
      setRecoveryMsg('Modo demonstração: disparo simulado.');
      return;
    }
    if (!token) {
      setRecoveryMsg('Faça login novamente para iniciar a recuperação.');
      return;
    }

    setRecovering(true);
    setRecoveryMsg('');
    try {
      const res = await fetch(`${API_BASE}/api/followup/recovery`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: customMessage.trim(),
          audience: recoveryAudience,
        }),
      });
      const data = await res.json();
      setRecoveryMsg(data.message || data.error || 'Recuperação iniciada.');
    } catch {
      setRecoveryMsg('Erro ao conectar com a API do Sérgio.');
    } finally {
      setRecovering(false);
    }
  }

  const audioSlotsMeta: {
    slot: AudioSlotType;
    title: string;
    subtitle: string;
  }[] = [
    {
      slot: 'tested',
      title: 'Áudio para quem JÁ fez teste',
      subtitle: 'Enviado automaticamente para puxar o fechamento após o teste grátis.',
    },
    {
      slot: 'not_tested',
      title: 'Áudio para quem AINDA NÃO testou',
      subtitle: 'Enviado para leads que chamaram no WhatsApp mas não geraram teste.',
    },
  ];

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none';
  const promoInputClass =
    'w-full rounded-lg border border-emerald-400 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 placeholder:text-emerald-700/50 focus:border-emerald-600 focus:outline-none';

  return (
    <JoseShell>
      {section !== 'ativacoes' && section !== 'revendedores' && (
        <PageHeading
          title={labels[section] ?? 'Operação'}
          subtitle={
            section === 'tutorial'
              ? 'Configure sua operação em poucos minutos seguindo o passo a passo.'
              : section === 'personalizacoes'
              ? 'Deixe o nome do assistente, os áudios de remarketing, os preços e as promoções com a cara da sua revenda.'
              : section === 'ads'
              ? 'Configure seu Meta Pixel (CAPI) e os dados do seu gestor de tráfego.'
              : 'Cada detalhe da sua revenda, no lugar certo.'
          }
        />
      )}

      {section === 'ativacoes' && <JoseActivations />}

      {section === 'revendedores' && <JoseResellers />}

      {section === 'ads' && (
        <section className="space-y-6">
          <JoseAds token={token ?? undefined} />
        </section>
      )}

      {section === 'tutorial' && (
        <section className="space-y-4">
          <div className="panel p-4 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-sm">
              <strong>Dica rápida:</strong> siga os passos na ordem abaixo. Assim que o
              WhatsApp de Vendas estiver conectado, o assistente já começa a responder,
              enviar logos dos apps, gerar testes e fazer remarketing automaticamente.
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {TUTORIAL_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.step}
                  className="panel p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-blue-100 text-blue-700">
                        Passo {item.step}
                      </span>
                      <Icon className="w-5 h-5 text-blue-600 opacity-80" />
                    </div>
                    <h3 className="text-base font-semibold">{item.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <div>
                    <Button variant="outline" size="sm" asChild>
                      <Link to={item.to} params={item.params ?? {}}>
                        {item.cta}
                        <ArrowUpRight className="w-4 h-4 ml-1" />
                      </Link>
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {section === 'personalizacoes' && (
        <section className="space-y-6">
          {loadingCustom ? (
            <div className="panel p-8 flex items-center justify-center gap-2 text-sm opacity-75">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              Carregando personalizações...
            </div>
          ) : (
            <>
              <div className="panel p-5 space-y-5">
                <div className="flex items-center gap-2">
                  <Bot className="w-5 h-5 text-blue-600" />
                  <h2 className="text-base font-semibold">Identidade do Assistente</h2>
                </div>
                <p className="text-sm text-muted-foreground">
                  Escolha como o bot deve se apresentar e qual voz padrão será usada nos áudios
                  automáticos de remarketing no WhatsApp.
                </p>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                      Nome do assistente
                    </label>
                    <input
                      type="text"
                      value={botName}
                      onChange={(e) => setBotName(e.target.value)}
                      placeholder="Ex: Sérgio, Ana, Carlos..."
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 mb-1.5">
                      <Mic className="w-3.5 h-3.5 text-blue-600" />
                      Voz padrão dos áudios de remarketing
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setAudioVoice('male')}
                        className={`rounded-lg border px-3 py-2 text-sm font-semibold transition ${
                          audioVoice === 'male'
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        🎙️ Masculina
                      </button>
                      <button
                        type="button"
                        onClick={() => setAudioVoice('female')}
                        className={`rounded-lg border px-3 py-2 text-sm font-semibold transition ${
                          audioVoice === 'female'
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        🎙️ Feminina
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Gravador de Áudio Próprio de Remarketing */}
              <div className="panel p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Mic className="w-5 h-5 text-blue-600" />
                  <div>
                    <h2 className="text-base font-semibold">Gravar Meu Próprio Áudio (Opcional)</h2>
                    <p className="text-xs text-muted-foreground">
                      Grave direto pelo microfone do celular ou computador. Seu áudio próprio tem
                      prioridade sobre a voz padrão e chega no WhatsApp como áudio gravado na hora.
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {audioSlotsMeta.map(({ slot, title, subtitle }) => {
                    const currentAudio = serverAudios[slot];
                    const isCustomActive = Boolean(
                      currentAudio?.filename?.startsWith('remarketing_')
                    );
                    const isRecordingThis = recordingSlot === slot;
                    const isBusy = uploadingAudioSlot === slot;
                    const draft = drafts[slot];

                    return (
                      <div
                        key={slot}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-semibold">{title}</div>
                            <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              isCustomActive
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-blue-100 text-blue-700'
                            }`}
                          >
                            {isCustomActive ? 'Áudio próprio' : 'Voz padrão'}
                          </span>
                        </div>

                        {currentAudio?.url && !draft && (
                          <div className="space-y-1">
                            <span className="text-[11px] text-muted-foreground block">
                              Áudio ativo atualmente:
                            </span>
                            <audio
                              key={`${slot}-${currentAudio.url}-${audioCacheBust}`}
                              controls
                              preload="metadata"
                              src={`${currentAudio.url}${currentAudio.url.includes('?') ? '&' : '?'}t=${audioCacheBust}`}
                              className="w-full h-9"
                              onError={() =>
                                toast.error(
                                  `Não foi possível reproduzir o áudio (${currentAudio.filename}). Envie ou grave um novo áudio.`
                                )
                              }
                            />
                          </div>
                        )}

                        {draft && (
                          <div className="rounded-lg border border-blue-300 bg-blue-50/80 p-3 space-y-2.5">
                            <span className="text-xs font-semibold text-blue-800 block">
                              Prévia da sua gravação:
                            </span>
                            <audio controls src={draft.url} className="w-full h-9" />
                            <div className="flex items-center gap-2">
                              <Button
                                type="button"
                                size="sm"
                                className="brand-button"
                                disabled={isBusy}
                                onClick={() => uploadAudioBlob(slot, draft.blob, draft.ext)}
                              >
                                {isBusy ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />
                                ) : (
                                  <Save className="w-3.5 h-3.5 mr-1" />
                                )}
                                Salvar áudio
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={isBusy}
                                onClick={() => discardDraft(slot)}
                              >
                                <Trash2 className="w-3.5 h-3.5 mr-1" />
                                Descartar
                              </Button>
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {isRecordingThis ? (
                            <button
                              type="button"
                              onClick={stopRecording}
                              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                            >
                              <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                              <Square className="w-3.5 h-3.5 fill-current" />
                              Parar ({formatTimer(recordingSeconds)})
                            </button>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={Boolean(recordingSlot) || isBusy}
                              onClick={() => startRecording(slot)}
                            >
                              <Mic className="w-3.5 h-3.5 mr-1 text-blue-600" />
                              Gravar áudio
                            </Button>
                          )}

                          <label
                            className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition ${
                              Boolean(recordingSlot) || isBusy
                                ? 'opacity-50 pointer-events-none'
                                : 'cursor-pointer hover:bg-slate-50'
                            }`}
                          >
                            <Upload className="w-3.5 h-3.5" />
                            Enviar arquivo
                            <input
                              type="file"
                              accept="audio/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0] || null;
                                void handleFileSelect(slot, file);
                                e.target.value = '';
                              }}
                            />
                          </label>

                          {isCustomActive && !isRecordingThis && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => resetToDefaultAudio(slot)}
                              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-blue-700 ml-auto"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Usar voz padrão
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="panel p-5 space-y-5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-blue-600" />
                    <h2 className="text-base font-semibold">Tabela de Preços (R$)</h2>
                  </div>
                  <Button
                    className="brand-button"
                    onClick={saveCustomizations}
                    disabled={savingCustom}
                  >
                    {savingCustom ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-1" />
                    ) : (
                      <Save className="w-4 h-4 mr-1" />
                    )}
                    Salvar personalizações
                  </Button>
                </div>

                {/* Chave de Preço Promocional */}
                <div
                  className={`rounded-xl border p-4 flex items-center justify-between gap-3 flex-wrap transition ${
                    promoActive
                      ? 'border-emerald-500/40 bg-emerald-50'
                      : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <Tag
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        promoActive ? 'text-emerald-600' : 'text-blue-600'
                      }`}
                    />
                    <div>
                      <div className="text-sm font-semibold">
                        Modo Promocional nos Planos
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Quando ativo, o assistente destaca o valor promocional nas conversas, no follow-up e gera o Pix já com desconto (planos em branco usam o preço normal).
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPromoActive((v) => !v)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      promoActive
                        ? 'bg-emerald-600 text-white'
                        : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {promoActive ? 'Promoção ATIVA' : 'Ativar promoção'}
                  </button>
                </div>

                {/* 1 Tela */}
                <div className="space-y-3">
                  <strong className="text-sm block">1 Tela</strong>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {([1, 3, 6, 12] as const).map((m) => (
                      <div key={`1-${m}`} className="space-y-1.5">
                        <label className="text-xs font-medium text-slate-600 block">
                          {m === 1 ? 'Mensal' : m === 3 ? 'Trimestral' : m === 6 ? 'Semestral' : 'Anual'}
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={prices[1][m]}
                          onChange={(e) => updatePrice(1, m, e.target.value)}
                          className={inputClass}
                        />
                        {promoActive && (
                          <input
                            type="number"
                            step="0.01"
                            placeholder="Promo (opcional)"
                            value={promoPrices[1][m]}
                            onChange={(e) => updatePromoPrice(1, m, e.target.value)}
                            className={promoInputClass}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2 Telas */}
                <div className="space-y-3">
                  <strong className="text-sm block">2 Telas</strong>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {([1, 3, 6, 12] as const).map((m) => (
                      <div key={`2-${m}`} className="space-y-1.5">
                        <label className="text-xs font-medium text-slate-600 block">
                          {m === 1
                            ? 'Mensal'
                            : m === 3
                              ? 'Trimestral'
                              : m === 6
                                ? 'Semestral'
                                : 'Anual (opcional)'}
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          placeholder={m === 12 ? 'Opcional' : undefined}
                          value={prices[2][m] ?? ''}
                          onChange={(e) => updatePrice(2, m, e.target.value)}
                          className={inputClass}
                        />
                        {promoActive && (
                          <input
                            type="number"
                            step="0.01"
                            placeholder="Promo (opcional)"
                            value={promoPrices[2][m]}
                            onChange={(e) => updatePromoPrice(2, m, e.target.value)}
                            className={promoInputClass}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3 Telas (Mensal, Trimestral, Semestral) */}
                <div className="space-y-3">
                  <strong className="text-sm block">3 Telas</strong>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-w-2xl">
                    {([1, 3, 6] as const).map((m) => (
                      <div key={`3-${m}`} className="space-y-1.5">
                        <label className="text-xs font-medium text-slate-600 block">
                          {m === 1 ? 'Mensal' : m === 3 ? 'Trimestral' : 'Semestral'}
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={prices[3][m] ?? ''}
                          onChange={(e) => updatePrice(3, m, e.target.value)}
                          className={inputClass}
                        />
                        {promoActive && (
                          <input
                            type="number"
                            step="0.01"
                            placeholder="Promo (opcional)"
                            value={promoPrices[3][m]}
                            onChange={(e) => updatePromoPrice(3, m, e.target.value)}
                            className={promoInputClass}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* 4 Telas */}
                <div className="grid grid-cols-2 gap-3 max-w-xs">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-600 block">4 Telas (Mensal)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={prices[4][1]}
                      onChange={(e) => updatePrice(4, 1, e.target.value)}
                      className={inputClass}
                    />
                    {promoActive && (
                      <input
                        type="number"
                        step="0.01"
                        placeholder="Promo (opcional)"
                        value={promoPrices[4][1]}
                        onChange={(e) => updatePromoPrice(4, 1, e.target.value)}
                        className={promoInputClass}
                      />
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {section === 'leads' && (
        <section
          className="grid gap-4 mb-6"
          style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}
        >
          <div className="panel">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Conversas hoje</span>
              <MessageSquare size={15} />
            </div>
            <p className="text-2xl font-semibold mt-2">{leadStats.conversations_today}</p>
          </div>

          <div className="panel">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Testes feitos</span>
              <FlaskConical size={15} />
            </div>
            <p className="text-2xl font-semibold mt-2">{leadStats.tests_today}</p>
          </div>

          <div className="panel">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Vendas hoje</span>
              <ShoppingBag size={15} />
            </div>
            <p className="text-2xl font-semibold mt-2">{leadStats.sales_today}</p>
          </div>

          <div className="panel">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Conversão</span>
              <TrendingUp size={15} />
            </div>
            <p className="text-2xl font-semibold mt-2">{leadStats.conversion_rate}%</p>
          </div>
        </section>
      )}

      {section === 'follow-up' && (
        <div className="space-y-4 mb-4">
          <section className="panel p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-blue-600" />
                <div>
                  <h2 className="text-base font-semibold">Público do Follow-Up Automático</h2>
                  <p className="text-xs text-muted-foreground">
                    Escolha quem o assistente deve chamar automaticamente (das 08h às 22h).
                  </p>
                </div>
              </div>
              <Button
                className="brand-button"
                onClick={saveFollowupSettings}
                disabled={savingFollowup || loadingFollowup}
              >
                {savingFollowup ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-1" />
                ) : (
                  <Save className="w-4 h-4 mr-1" />
                )}
                Salvar público
              </Button>
            </div>

            {loadingFollowup ? (
              <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Carregando configuração...
              </div>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {FOLLOWUP_AUDIENCE_OPTIONS.map((opt) => {
                  const selected = followupAudience === opt.value;
                  return (
                    <button
                      type="button"
                      key={opt.value}
                      onClick={() => setFollowupAudience(opt.value)}
                      className={`text-left rounded-xl border p-3.5 transition ${
                        selected
                          ? 'border-blue-600 bg-blue-50'
                          : 'border-slate-200 bg-white hover:border-blue-300'
                      }`}
                    >
                      <div className="text-sm font-semibold">{opt.label}</div>
                      <p className="text-xs text-muted-foreground mt-0.5">{opt.description}</p>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="panel">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <h2 className="text-base font-semibold">Tentativa de recuperação</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Envia para até 40 contatos do público escolhido (pausa automática de 45s a 90s entre envios). Deixe em branco para usar as mensagens automáticas rotativas.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {RECOVERY_AUDIENCE_OPTIONS.map((opt) => {
                  const active = recoveryAudience === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setRecoveryAudience(opt.value)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <textarea
                rows={3}
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                placeholder="Opcional: escreva sua mensagem personalizada aqui..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />

              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleRecoveryBlast}
                  disabled={recovering}
                  className="brand-button inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold disabled:opacity-50"
                >
                  <Send size={15} />
                  {recovering ? 'Iniciando disparos...' : 'Tentativa de recuperação'}
                </button>
                {recoveryMsg && (
                  <p className="text-sm text-muted-foreground">{recoveryMsg}</p>
                )}
              </div>
            </div>
          </section>
        </div>
      )}

      {section === 'tutorial' ||
      section === 'personalizacoes' ||
      section === 'ativacoes' ||
      section === 'revendedores' ||
      section === 'ads' ? null : filtered.length ? (
        <section className="panel chat-list-panel">
          {filtered.map((chat) => (
            <ConversationRow key={chat.id} conversation={chat} />
          ))}
        </section>
      ) : section === 'novidades' ? (
        <section className="panel">
          <JoseNovidades />
        </section>
      ) : section === 'gestor-jose' ? (
        <section className="panel">
          <JoseGestorClientes />
        </section>
      ) : (
        <EmptyState
          title="Um novo capítulo começa aqui."
          text={`Seus registros de ${(labels[section] ?? 'operação').toLowerCase()} aparecerão aqui quando a operação estiver conectada.`}
        />
      )}
    </JoseShell>
  );
}