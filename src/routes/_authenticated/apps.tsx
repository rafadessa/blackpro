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
  Sparkles,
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

interface PanelAppsPreset {
  id: string;
  label: string;
  description: string;
  apps: AppsConfig;
}

const API_URL = (
  import.meta.env.VITE_API_URL ||
  'https://bot-streaming-bot-sigma-apii.celuyv.easypanel.host'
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

// Presets de aplicativos por painel Sigma (fácil de expandir para novos painéis)
const PANEL_APP_PRESETS: PanelAppsPreset[] = [
  {
    id: 'sigma_default',
    label: 'Painel Sigma Padrão',
    description: 'Apps padrão (Zuxo Player, Watch Hub, HD Player, Clouddy).',
    apps: {
      samsung: [
        {
          name: 'ZUXO PLAYER',
          logo: '',
          instructions: 'Baixe na loja da TV Samsung e informe o código/usuário gerado.',
        },
        {
          name: 'WATCH HUB',
          logo: '',
          instructions: 'Baixe o Watch Hub na loja da TV e use o código do provedor.',
        },
        {
          name: 'CLOUDDY',
          logo: '',
          instructions: 'Crie uma conta no Clouddy e envie o e-mail para ativação.',
        },
      ],
      lg: [
        {
          name: 'ZUXO PLAYER',
          logo: '',
          instructions: 'Baixe na LG Content Store e informe os dados de acesso.',
        },
        {
          name: 'WATCH HUB',
          logo: '',
          instructions: 'Baixe o Watch Hub na LG Content Store e informe o código do provedor.',
        },
        {
          name: 'CLOUDDY',
          logo: '',
          instructions: 'Crie uma conta no Clouddy e envie o e-mail para ativação.',
        },
      ],
      roku: [
        {
          name: 'IBO PRO PLAYER',
          logo: '',
          instructions: 'Baixe na loja Roku e envie foto do MAC e Device Key.',
        },
        {
          name: 'CLOUDDY',
          logo: '',
          instructions: 'Baixe na loja Roku, crie a conta e envie o e-mail.',
        },
      ],
      android: [
        {
          name: 'HD PLAYER',
          logo: '',
          instructions: 'Baixe na Play Store ou Downloader e entre com usuário, senha e host.',
        },
        {
          name: 'ZUXO PLAYER',
          logo: '',
          instructions: 'Baixe na Play Store e entre com os dados gerados.',
        },
      ],
    },
  },
  {
    id: 'life_sigma',
    label: 'Life Sigma (life.sigma.vin)',
    description: 'Preset otimizado para revendedores do painel life.sigma.vin.',
    apps: {
      samsung: [
        {
          name: 'IBO PRO PLAYER',
          logo: '',
          instructions: 'Baixe o IBO Pro na loja Samsung e envie o MAC e a Key.',
        },
        {
          name: 'SMARTONE IPTV',
          logo: '',
          instructions: 'Baixe o SmartOne na loja Samsung e envie o MAC da TV.',
        },
        {
          name: 'CLOUDDY',
          logo: '',
          instructions: 'Baixe o Clouddy, crie sua conta e informe o e-mail.',
        },
      ],
      lg: [
        {
          name: 'IBO PRO PLAYER',
          logo: '',
          instructions: 'Baixe o IBO Pro na LG Content Store e envie o MAC e a Key.',
        },
        {
          name: 'SMARTONE IPTV',
          logo: '',
          instructions: 'Baixe o SmartOne na loja LG e envie o MAC da TV.',
        },
        {
          name: 'CLOUDDY',
          logo: '',
          instructions: 'Baixe o Clouddy, crie sua conta e informe o e-mail.',
        },
      ],
      roku: [
        {
          name: 'IBO PRO PLAYER',
          logo: '',
          instructions: 'Baixe o IBO Pro na loja Roku e envie o MAC e a Key.',
        },
        {
          name: 'META PLAYER',
          logo: '',
          instructions: 'Baixe o Meta Player na loja Roku e envie o código da tela.',
        },
      ],
      android: [
        {
          name: 'XCIPTV PLAYER',
          logo: '',
          instructions: 'Baixe o XCIPTV na Play Store e informe DNS, usuário e senha.',
        },
        {
          name: 'IPTV SMARTERS PRO',
          logo: '',
          instructions: 'Baixe o Smarters Pro e entre usando Login com API Xtream.',
        },
      ],
    },
  },
];

export const Route = createFileRoute('/_authenticated/apps')({
  head: () =>
    joseHead(
      'Apps e logos',
      'Gerencie os aplicativos e a ordem usada no atendimento do Sérgio.'
    ),
  component: Apps,
});

function Apps() {
  const [config, setConfig] = useState<AppsConfig>(EMPTY_CONFIG);
  const [activeDevice, setActiveDevice] = useState<DeviceKey>('samsung');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('sigma_default');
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

  function applyPanelPreset() {
    const preset = PANEL_APP_PRESETS.find((p) => p.id === selectedPresetId);
    if (!preset) return;
    setConfig({
      samsung: [...preset.apps.samsung],
      lg: [...preset.apps.lg],
      roku: [...preset.apps.roku],
      android: [...preset.apps.android],
    });
    toast.info(
      `Preset "${preset.label}" carregado! Revise se quiser e clique em Salvar para aplicar no Sérgio.`
    );
  }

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
    toast.info('App adicionado! Clique em Salvar para aplicar no Sérgio.');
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
        toast.success('Ordem e aplicativos salvos! O Sérgio já está usando.');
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
        toast.success('Domínio do HD Player salvo! O Sérgio já está usando.');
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
  const selectedPreset = PANEL_APP_PRESETS.find((p) => p.id === selectedPresetId);
  const fieldClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none';

  return (
    <JoseShell>
      <PageHeading
        title="Apps e ordem de indicação."
        subtitle="Escolha quais aplicativos o Sérgio indica primeiro em cada TV."
      />

      {/* Addon: Preset rápido por Painel Sigma */}
      <div className="panel p-4 mb-6 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-blue-600" />
          <strong className="text-sm text-slate-900">
            Preset de aplicativos por Painel Sigma
          </strong>
        </div>
        <p className="text-xs text-slate-500">
          Trocou de painel Sigma? Selecione o servidor abaixo para carregar a lista de
          aplicativos recomendada para todas as TVs de uma vez.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Selecionar preset de painel Sigma"
            value={selectedPresetId}
            onChange={(e) => setSelectedPresetId(e.target.value)}
            className="flex-1 min-w-[220px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          >
            {PANEL_APP_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </select>
          <Button type="button" variant="outline" onClick={applyPanelPreset}>
            Aplicar preset
          </Button>
        </div>
        {selectedPreset && (
          <p className="text-xs text-blue-700">{selectedPreset.description}</p>
        )}
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {DEVICES.map((device) => (
          <Button
            key={device.key}
            className={activeDevice === device.key ? 'brand-button' : undefined}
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
          <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
          Carregando aplicativos...
        </div>
      ) : (
        <div className="space-y-6">
          <div className="panel p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <strong>
                Ordem de indicação ·{' '}
                {DEVICES.find((d) => d.key === activeDevice)?.label}
              </strong>
              <Button
                className="brand-button"
                onClick={saveConfig}
                disabled={saving}
              >
                <Save className="w-4 h-4 mr-1" />
                {saving ? 'Salvando...' : 'Salvar alterações'}
              </Button>
            </div>

            {currentList.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">
                Nenhum aplicativo configurado para este dispositivo. Adicione um abaixo
                ou aplique um preset acima.
              </p>
            ) : (
              <div className="space-y-2">
                {currentList.map((app, index) => (
                  <div
                    key={`${app.name}-${index}`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                        {index + 1}
                      </span>
                      {app.logo && (
                        <img
                          src={app.logo}
                          alt={app.name}
                          className="h-9 w-9 rounded object-cover border border-slate-200 bg-white"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-slate-900 truncate">
                          {app.name}
                        </div>
                        {app.instructions && (
                          <div className="text-xs text-slate-500 line-clamp-2">
                            {app.instructions}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        disabled={index === 0}
                        onClick={() => moveApp(index, -1)}
                        title="Subir"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        disabled={index === currentList.length - 1}
                        onClick={() => moveApp(index, 1)}
                        title="Descer"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        onClick={() => removeApp(index)}
                        className="text-rose-600 hover:text-rose-700"
                        title="Remover"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Adicionar novo app */}
          <div className="panel p-4 space-y-3">
            <strong className="text-sm text-slate-900">
              Adicionar aplicativo em{' '}
              {DEVICES.find((d) => d.key === activeDevice)?.label}
            </strong>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Nome do app (ex: IBO PRO PLAYER)"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className={fieldClass}
              />
              <input
                type="url"
                placeholder="URL da logo (opcional)"
                value={newLogo}
                onChange={(e) => setNewLogo(e.target.value)}
                className={fieldClass}
              />
            </div>
            <textarea
              rows={2}
              placeholder="Instruções que o Sérgio deve passar ao cliente (ex: baixar na loja e enviar MAC + Key)"
              value={newInstructions}
              onChange={(e) => setNewInstructions(e.target.value)}
              className={fieldClass}
            />
            <Button type="button" variant="outline" onClick={addApp}>
              <Plus className="w-4 h-4 mr-1" />
              Adicionar à lista
            </Button>
          </div>

          {/* Domínio / Host do HD Player */}
          <div className="panel p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-blue-600" />
              <strong className="text-sm text-slate-900">
                Domínio / Host do HD Player
              </strong>
            </div>
            <p className="text-xs text-slate-500">
              Host enviado pelo Sérgio quando o cliente instala o HD Player.
            </p>
            <div className="flex flex-wrap gap-2">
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
                className="flex-1 min-w-[200px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {availableHdHosts.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
                <option value="__custom__">Outro domínio personalizado...</option>
              </select>

              {isCustomHdHost && (
                <input
                  type="url"
                  placeholder="http://seu-dominio.org"
                  value={hdHost}
                  onChange={(e) => setHdHost(e.target.value)}
                  className="flex-1 min-w-[200px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              )}

              <Button
                className="brand-button"
                onClick={saveHdHost}
                disabled={savingHdHost}
              >
                <Save className="w-4 h-4 mr-1" />
                {savingHdHost ? 'Salvando...' : 'Salvar host'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </JoseShell>
  );
}