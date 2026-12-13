import { createFileRoute } from '@tanstack/react-router';
import { useState, useEffect } from 'react';
import {
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  Save,
  Tv,
  Globe,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { JoseShell } from '@/components/jose-shell';
import { PageHeading } from '@/components/jose-common';
import { Button } from '@/components/ui/button';
import { joseHead } from '@/lib/jose-head';

type DeviceKey = 'samsung' | 'lg' | 'roku' | 'android';

interface AppItem {
  name: string;
  logo: string;
  instructions: string;
}

type AppsConfig = Record<DeviceKey, AppItem[]>;

const API_URL = (
  import.meta.env.VITE_API_URL ||
  'https://bot-streaming-jose-api.celuyv.easypanel.host'
).replace(/\/$/, '');

const DEVICES: { key: DeviceKey; label: string }[] = [
  { key: 'samsung', label: 'Samsung' },
  { key: 'lg', label: 'LG' },
  { key: 'roku', label: 'Roku' },
  { key: 'android', label: 'Android / TV Box' },
];

const DEFAULT_HD_PLAYER_HOSTS = [
  'http://cp04.org',
  'http://1l03.org',
  'http://kx85.org',
  'http://te10.org',
  'http://yt41.org',
];

const EMPTY_CONFIG: AppsConfig = {
  samsung: [],
  lg: [],
  roku: [],
  android: [],
};

export const Route = createFileRoute('/_authenticated/apps')({
  head: () =>
    joseHead(
      'Apps e logos',
      'Gerencie os aplicativos e a ordem usada no atendimento do José.'
    ),
  component: Apps,
});

function Apps() {
  const [config, setConfig] = useState<AppsConfig>(EMPTY_CONFIG);
  const [activeDevice, setActiveDevice] = useState<DeviceKey>('samsung');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [newName, setNewName] = useState('');
  const [newLogo, setNewLogo] = useState('');
  const [newInstructions, setNewInstructions] = useState('');

  // Estados do Domínio / Host do HD Player
  const [availableHdHosts, setAvailableHdHosts] = useState<string[]>(
    DEFAULT_HD_PLAYER_HOSTS
  );
  const [hdHost, setHdHost] = useState<string>(DEFAULT_HD_PLAYER_HOSTS[0]);
  const [isCustomHdHost, setIsCustomHdHost] = useState(false);
  const [savingHdHost, setSavingHdHost] = useState(false);

  function getToken() {
    return (
      localStorage.getItem('jose_token') ||
      localStorage.getItem('token') ||
      ''
    );
  }

  useEffect(() => {
    let mounted = true;

    async function loadData() {
      const headers = { Authorization: `Bearer ${getToken()}` };
      try {
        const [appsRes, hdRes] = await Promise.all([
          fetch(`${API_URL}/api/reseller/apps`, { headers }),
          fetch(`${API_URL}/api/reseller/hd-player-host`, { headers }).catch(
            () => null
          ),
        ]);

        const appsData = await appsRes.json();
        if (mounted && appsRes.ok && appsData.apps) {
          setConfig(appsData.apps);
        } else if (mounted) {
          toast.error(appsData.error || 'Erro ao carregar aplicativos.');
        }

        if (mounted && hdRes && hdRes.ok) {
          const hdData = await hdRes.json().catch(() => ({}));
          const hostsList: string[] =
            Array.isArray(hdData.available_hosts) && hdData.available_hosts.length
              ? hdData.available_hosts
              : DEFAULT_HD_PLAYER_HOSTS;
          const current =
            hdData.hd_player_host || hdData.effective_host || hostsList[0];

          setAvailableHdHosts(hostsList);
          setHdHost(current);
          setIsCustomHdHost(!hostsList.includes(current));
        }
      } catch {
        if (mounted) toast.error('Falha de conexão ao buscar aplicativos.');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void loadData();
    return () => {
      mounted = false;
    };
  }, []);

  function moveApp(index: number, direction: -1 | 1) {
    const list = [...config[activeDevice]];
    const target = index + direction;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    setConfig((prev) => ({ ...prev, [activeDevice]: list }));
  }

  function removeApp(index: number) {
    const list = config[activeDevice].filter((_, i) => i !== index);
    setConfig((prev) => ({ ...prev, [activeDevice]: list }));
  }

  function addApp() {
    const name = newName.trim().toUpperCase();
    if (!name) {
      toast.error('Digite o nome do aplicativo.');
      return;
    }

    const item: AppItem = {
      name,
      logo: newLogo.trim(),
      instructions: newInstructions.trim(),
    };

    setConfig((prev) => ({
      ...prev,
      [activeDevice]: [...prev[activeDevice], item],
    }));

    setNewName('');
    setNewLogo('');
    setNewInstructions('');
    toast.info('App adicionado! Clique em Salvar para aplicar no José.');
  }

  async function saveConfig() {
    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/api/reseller/apps`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ apps: config }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Ordem e aplicativos salvos! O José já está usando.');
      } else {
        toast.error(data.error || 'Erro ao salvar aplicativos.');
      }
    } catch {
      toast.error('Erro de conexão ao salvar.');
    } finally {
      setSaving(false);
    }
  }

  async function saveHdHost() {
    const trimmed = hdHost.trim();
    if (isCustomHdHost && !trimmed) {
      toast.error('Digite o domínio personalizado do HD Player.');
      return;
    }

    setSavingHdHost(true);
    try {
      const res = await fetch(`${API_URL}/api/reseller/hd-player-host`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ hd_player_host: trimmed }),
      });
      const data = await res.json();
      if (res.ok) {
        const finalHost = data.effective_host || trimmed;
        setHdHost(finalHost);
        setIsCustomHdHost(!availableHdHosts.includes(finalHost));
        toast.success('Domínio do HD Player salvo! O José já está usando.');
      } else {
        toast.error(data.error || 'Erro ao salvar domínio do HD Player.');
      }
    } catch {
      toast.error('Erro de conexão ao salvar domínio.');
    } finally {
      setSavingHdHost(false);
    }
  }

  const currentList = config[activeDevice] || [];

  return (
    <JoseShell>
      <PageHeading
        title="Apps e ordem de indicação."
        subtitle="Escolha quais aplicativos o José indica primeiro em cada TV."
      />

      <div className="flex flex-wrap gap-2 mb-6">
        {DEVICES.map((device) => (
          <Button
            key={device.key}
            variant={activeDevice === device.key ? 'default' : 'outline'}
            onClick={() => setActiveDevice(device.key)}
          >
            <Tv className="w-4 h-4 mr-1" />
            {device.label}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="panel p-8 flex items-center justify-center gap-2 text-sm opacity-75">
          <Loader2 className="w-4 h-4 animate-spin" />
          Carregando aplicativos...
        </div>
      ) : (
        <div className="space-y-6">
          <div className="panel p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <strong>
                Ordem atual ({DEVICES.find((d) => d.key === activeDevice)?.label})
              </strong>
              <Button onClick={saveConfig} disabled={saving}>
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-1" />
                ) : (
                  <Save className="w-4 h-4 mr-1" />
                )}
                Salvar alterações
              </Button>
            </div>

            {currentList.length === 0 ? (
              <p className="text-sm opacity-70 py-4">
                Nenhum app nesta lista. Adicione um abaixo.
              </p>
            ) : (
              <div className="space-y-2">
                {currentList.map((app, index) => (
                  <div
                    key={`${app.name}-${index}`}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg border border-white/10 bg-black/20"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xs font-bold px-2 py-1 rounded bg-amber-500/20 text-amber-400">
                        {index + 1}º
                      </span>

                      {app.logo ? (
                        <img
                          src={app.logo}
                          alt={app.name}
                          className="w-9 h-9 rounded object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded bg-white/10 flex items-center justify-center text-xs font-bold shrink-0">
                          {app.name.slice(0, 2)}
                        </div>
                      )}

                      <div className="min-w-0">
                        <div className="font-semibold text-sm truncate">
                          {app.name}
                        </div>
                        {app.instructions && (
                          <div className="text-xs opacity-70 truncate">
                            {app.instructions}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        size="icon"
                        variant="ghost"
                        disabled={index === 0}
                        onClick={() => moveApp(index, -1)}
                        title="Subir prioridade"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        disabled={index === currentList.length - 1}
                        onClick={() => moveApp(index, 1)}
                        title="Descer prioridade"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => removeApp(index)}
                        title="Remover app"
                      >
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="panel p-4 space-y-3">
            <strong>Adicionar novo aplicativo</strong>
            <div className="grid gap-3 md:grid-cols-3">
              <input
                type="text"
                placeholder="Nome do app (ex: SMARTONE IPTV)"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/30 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="URL do logo (opcional)"
                value={newLogo}
                onChange={(e) => setNewLogo(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/30 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Instrução extra (ex: código Downloader)"
                value={newInstructions}
                onChange={(e) => setNewInstructions(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/30 px-3 py-2 text-sm"
              />
            </div>
            <Button variant="outline" onClick={addApp}>
              <Plus className="w-4 h-4 mr-1" />
              Adicionar à lista
            </Button>
          </div>

          <div className="panel p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-amber-400" />
                <strong>Domínio / Host do HD Player</strong>
              </div>
              <Button onClick={saveHdHost} disabled={savingHdHost}>
                {savingHdHost ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-1" />
                ) : (
                  <Save className="w-4 h-4 mr-1" />
                )}
                Salvar domínio
              </Button>
            </div>

            <p className="text-xs opacity-70">
              Escolha qual host o José vai enviar no campo XC Account do HD Player para seus clientes, ou digite seu domínio próprio.
            </p>

            <div className="grid gap-3 md:grid-cols-2">
              <select
                value={isCustomHdHost ? '__custom__' : hdHost}
                onChange={(e) => {
                  if (e.target.value === '__custom__') {
                    setIsCustomHdHost(true);
                    setHdHost('');
                  } else {
                    setIsCustomHdHost(false);
                    setHdHost(e.target.value);
                  }
                }}
                className="w-full rounded-md border border-white/15 bg-black/30 px-3 py-2 text-sm"
              >
                {availableHdHosts.map((host) => (
                  <option key={host} value={host} className="bg-zinc-900 text-white">
                    {host}
                  </option>
                ))}
                <option value="__custom__" className="bg-zinc-900 text-white">
                  Personalizado (digitar meu domínio)
                </option>
              </select>

              {isCustomHdHost && (
                <input
                  type="text"
                  placeholder="Ex: http://meudominio.org"
                  value={hdHost}
                  onChange={(e) => setHdHost(e.target.value)}
                  className="w-full rounded-md border border-white/15 bg-black/30 px-3 py-2 text-sm"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </JoseShell>
  );
}
