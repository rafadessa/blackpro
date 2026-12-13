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
  Copy,
} from 'lucide-react';
import { toast } from 'sonner';
import { JoseShell } from '@/components/jose-shell';
import { PageHeading } from '@/components/jose-common';
import { Button } from '@/components/ui/button';
import { joseHead } from '@/lib/jose-head';

type DeviceKey =
  | 'samsung'
  | 'lg'
  | 'roku'
  | 'vidaa'
  | 'old_tvs'
  | 'firestick'
  | 'android'
  | 'ios'
  | 'pc_xbox';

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
  server_host?: string;
  dns_stb?: string[];
  downloader_code?: string;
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
  { key: 'vidaa', label: 'Sistema VIDAA' },
  { key: 'old_tvs', label: 'TVs Antigas (TCL/Philco/Philips)' },
  { key: 'firestick', label: 'Firestick' },
  { key: 'android', label: 'Android / TV Android' },
  { key: 'ios', label: 'iOS / iPhone' },
  { key: 'pc_xbox', label: 'PC, Notebook e Xbox' },
];

const DEFAULT_HD_PLAYER_HOSTS = [
  'http://plus.lat',
  'http://bsinxx.cc',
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
  vidaa: [],
  old_tvs: [],
  firestick: [],
  android: [],
  ios: [],
  pc_xbox: [],
};

const PANEL_APP_PRESETS: PanelAppsPreset[] = [
  {
    id: 'sigma_default',
    label: 'Painel Sigma Padrão / Plus',
    description:
      'Host http://plus.lat | Samsung & LG: Zuxo, Clouddy, Watch Hub | VIDAA & TVs antigas: Clouddy | Android: Downloader (8659974 Slim Smart, 3718531 Slim Ibo, 5897858 Slim XC Light) | iOS: http://slim.webplayer.top.',
    server_host: 'http://plus.lat',
    dns_stb: [
      '162.212.154.241',
      '49.13.95.95',
      '65.108.245.51',
      '5.161.202.43',
    ],
    downloader_code: '8659974',
    apps: {
      samsung: [
        {
          name: 'ZUXO PLAYER',
          logo: '',
          instructions:
            'Preencha: Campo 1: slim | Campo 2: usuário | Campo 3: senha.',
        },
        {
          name: 'CLOUDDY',
          logo: '',
          instructions:
            'Instale o Clouddy na loja da TV, crie sua conta e informe o e-mail para configuração.',
        },
        {
          name: 'WATCH HUB',
          logo: '',
          instructions:
            'Instale o Watch Hub na loja da TV e informe o código do provedor.',
        },
      ],
      lg: [
        {
          name: 'ZUXO PLAYER',
          logo: '',
          instructions:
            'Preencha: Campo 1: slim | Campo 2: usuário | Campo 3: senha.',
        },
        {
          name: 'CLOUDDY',
          logo: '',
          instructions:
            'Instale o Clouddy na LG Content Store, crie sua conta e informe o e-mail para configuração.',
        },
        {
          name: 'WATCH HUB',
          logo: '',
          instructions:
            'Instale o Watch Hub na LG Content Store e informe o código do provedor.',
        },
      ],
      roku: [
        {
          name: 'ZUXO PLAYER',
          logo: '',
          instructions:
            'Preencha: Campo 1: slim | Campo 2: usuário | Campo 3: senha.',
        },
        {
          name: 'WATCH HUB',
          logo: '',
          instructions:
            'Instale o Watch Hub na loja Roku e informe o código do provedor.',
        },
        {
          name: 'CLOUDDY',
          logo: '',
          instructions:
            'Instale o Clouddy na loja Roku, crie sua conta e informe o e-mail.',
        },
      ],
      vidaa: [
        {
          name: 'CLOUDDY',
          logo: '',
          instructions:
            'Para sistema VIDAA, utilize o Clouddy: instale na TV, crie a conta e informe o e-mail.',
        },
      ],
      old_tvs: [
        {
          name: 'CLOUDDY',
          logo: '',
          instructions:
            'Para TVs antigas TCL, Philco e Philips, indique o Clouddy (ou DNS STB / Smart UP: 162.212.154.241 | 49.13.95.95 | 65.108.245.51 | 5.161.202.43).',
        },
      ],
      firestick: [
        {
          name: 'SLIM SMART (DOWNLOADER 8659974)',
          logo: '',
          instructions:
            'Downloader: 8659974 - Slim Smart (PREFERÊNCIA) | 3718531 - Slim Ibo | 5897858 - Slim XC Light | Host: http://plus.lat.',
        },
        {
          name: 'XCIPTV PLAYER',
          logo: '',
          instructions:
            'Preencha: Campo 1: http://plus.lat | Campo 2: usuário | Campo 3: senha.',
        },
      ],
      android: [
        {
          name: 'SLIM SMART (DOWNLOADER 8659974)',
          logo: '',
          instructions:
            'Códigos Downloader: 8659974 - Slim Smart (PREFERÊNCIA) | 3718531 - Slim Ibo | 5897858 - Slim XC Light. Host: http://plus.lat.',
        },
        {
          name: 'SLIM IBO (DOWNLOADER 3718531)',
          logo: '',
          instructions:
            'Instale via Downloader código 3718531 e entre com usuário e senha.',
        },
        {
          name: 'SLIM XC LIGHT (DOWNLOADER 5897858)',
          logo: '',
          instructions:
            'Instale via Downloader código 5897858 e entre com usuário e senha.',
        },
      ],
      ios: [
        {
          name: 'WEBPLAYER IOS (http://slim.webplayer.top)',
          logo: '',
          instructions:
            'Acesse pelo navegador no iPhone/iPad: http://slim.webplayer.top com usuário e senha.',
        },
      ],
      pc_xbox: [
        {
          name: 'WEBPLAYER (http://slim.webplayer.top)',
          logo: '',
          instructions:
            'Acesse pelo navegador: http://slim.webplayer.top com usuário e senha.',
        },
        {
          name: 'IPTV SMARTERS',
          logo: '',
          instructions:
            'Campo 1: PlusTV | Campo 2: usuário | Campo 3: senha | Campo 4: http://plus.lat (Portugal: http://slimpt.site).',
        },
      ],
    },
  },
  {
    id: 'life_sigma',
    label: 'Life Sigma (life.sigma.vin)',
    description:
      'Watch Hub, Sintonia, Clouddy, Black Pro (Downloader 1030537), Host http://bsinxx.cc, Webplayer e DNS STB/V3.',
    server_host: 'http://bsinxx.cc',
    dns_stb: ['192.99.169.241', '51.161.11.163', '192.99.83.29'],
    downloader_code: '1030537',
    apps: {
      samsung: [
        {
          name: 'WATCH HUB',
          logo: '',
          instructions:
            'Baixe o Watch Hub na loja da TV Samsung e informe o código do provedor. (DNS STB/V3: 192.99.169.241 | 51.161.11.163 | 192.99.83.29)',
        },
        {
          name: 'SINTONIA',
          logo: '',
          instructions:
            'Baixe o Sintonia na loja da TV Samsung e entre com os dados de acesso gerados.',
        },
        {
          name: 'CLOUDDY',
          logo: '',
          instructions:
            'Baixe o Clouddy na loja da TV Samsung, crie sua conta e informe o e-mail para ativação.',
        },
      ],
      lg: [
        {
          name: 'WATCH HUB',
          logo: '',
          instructions:
            'Baixe o Watch Hub na LG Content Store e informe o código do provedor. (DNS STB/V3: 192.99.169.241 | 51.161.11.163 | 192.99.83.29)',
        },
        {
          name: 'SINTONIA',
          logo: '',
          instructions:
            'Baixe o Sintonia na LG Content Store e entre com os dados de acesso gerados.',
        },
        {
          name: 'CLOUDDY',
          logo: '',
          instructions:
            'Baixe o Clouddy na LG Content Store, crie sua conta e informe o e-mail para ativação.',
        },
      ],
      roku: [
        {
          name: 'BLACK PRO',
          logo: '',
          instructions:
            'Baixe o Black Pro na loja Roku e entre com os dados de acesso gerados.',
        },
        {
          name: 'WATCH HUB',
          logo: '',
          instructions:
            'Baixe o Watch Hub na loja Roku e informe o código do provedor.',
        },
        {
          name: 'CLOUDDY',
          logo: '',
          instructions:
            'Baixe o Clouddy na loja Roku, crie sua conta e informe o e-mail para ativação.',
        },
      ],
      vidaa: [
        {
          name: 'CLOUDDY',
          logo: '',
          instructions:
            'Baixe o Clouddy na loja da TV VIDAA, crie sua conta e informe o e-mail para ativação.',
        },
        {
          name: 'SINTONIA',
          logo: '',
          instructions:
            'Baixe o Sintonia na loja da TV VIDAA e entre com os dados de acesso gerados.',
        },
      ],
      old_tvs: [
        {
          name: 'CLOUDDY',
          logo: '',
          instructions:
            'Para TVs antigas TCL, Philco e Philips, indique apenas o Clouddy. Peça para criar a conta e enviar o e-mail.',
        },
      ],
      firestick: [
        {
          name: 'BLACK PRO',
          logo: '',
          instructions:
            'Instale via app Downloader usando o código 1030537 e entre com usuário, senha e host http://bsinxx.cc.',
        },
        {
          name: 'SINTONIA',
          logo: '',
          instructions:
            'Instale o Sintonia no Firestick e entre com usuário, senha e host http://bsinxx.cc.',
        },
      ],
      android: [
        {
          name: 'BLACK PRO',
          logo: '',
          instructions:
            'Instale o Black Pro no Android / TV Android (Código Downloader: 1030537) e entre com usuário, senha e host http://bsinxx.cc.',
        },
      ],
      ios: [
        {
          name: 'WEBPLAYER (IOS / IPHONE)',
          logo: '',
          instructions:
            'Acesse pelo navegador Safari no iPhone/iPad: http://blackweb.cc e entre com usuário e senha.',
        },
      ],
      pc_xbox: [
        {
          name: 'WEBPLAYER 1 (PC / NOTEBOOK / XBOX)',
          logo: '',
          instructions:
            'Acesse pelo navegador: http://blackweb.cc e faça login com usuário e senha.',
        },
        {
          name: 'WEBPLAYER 2 (ALTERNATIVO)',
          logo: '',
          instructions:
            'Link alternativo pelo navegador: http://tiktokcdn.us e faça login com usuário e senha.',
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

  // Estados do Domínio / Host do Servidor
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
          setConfig({ ...EMPTY_CONFIG, ...appsData.apps });
        } else if (mounted) {
          toast.error(appsData.error || 'Erro ao carregar aplicativos.');
        }

        if (mounted && hdRes && hdRes.ok) {
          const hdData = await hdRes.json().catch(() => ({}));
          const backendHosts: string[] =
            Array.isArray(hdData.available_hosts) && hdData.available_hosts.length
              ? hdData.available_hosts
              : [];
          const mergedHosts = Array.from(
            new Set([...DEFAULT_HD_PLAYER_HOSTS, ...backendHosts])
          );
          const current =
            hdData.hd_player_host || hdData.effective_host || mergedHosts[0];

          setAvailableHdHosts(mergedHosts);
          setHdHost(current);
          setIsCustomHdHost(!mergedHosts.includes(current));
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

    const nextConfig: AppsConfig = { ...EMPTY_CONFIG };
    (Object.keys(EMPTY_CONFIG) as DeviceKey[]).forEach((key) => {
      nextConfig[key] = [...(preset.apps[key] || [])];
    });
    setConfig(nextConfig);

    if (preset.server_host) {
      setHdHost(preset.server_host);
      setIsCustomHdHost(!availableHdHosts.includes(preset.server_host));
    }

    toast.info(
      `Preset "${preset.label}" carregado! Clique em Salvar alterações e Salvar host para aplicar no Sérgio.`
    );
  }

  function moveApp(index: number, direction: -1 | 1) {
    const list = [...(config[activeDevice] || [])];
    const target = index + direction;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    setConfig((prev) => ({ ...prev, [activeDevice]: list }));
  }

  function removeApp(index: number) {
    const list = (config[activeDevice] || []).filter((_, i) => i !== index);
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
      [activeDevice]: [...(prev[activeDevice] || []), item],
    }));

    setNewName('');
    setNewLogo('');
    setNewInstructions('');
    toast.info('App adicionado! Clique em Salvar alterações para aplicar no Sérgio.');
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
      toast.error('Digite o domínio personalizado do servidor.');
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
        toast.success('Domínio / Host salvo! O Sérgio já está usando.');
      } else {
        toast.error(data.error || 'Erro ao salvar domínio / host.');
      }
    } catch {
      toast.error('Erro de conexão ao salvar domínio.');
    } finally {
      setSavingHdHost(false);
    }
  }

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copiado!`);
    } catch {
      toast.error('Não foi possível copiar.');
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
          aplicativos e o host recomendados para todos os dispositivos de uma vez.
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
          <div className="space-y-2 pt-1">
            <p className="text-xs text-blue-700">{selectedPreset.description}</p>
            {(selectedPreset.server_host ||
              selectedPreset.dns_stb?.length ||
              selectedPreset.downloader_code) && (
              <div className="flex flex-wrap gap-2 text-xs">
                {selectedPreset.server_host && (
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(selectedPreset.server_host!, 'Host do servidor')
                    }
                    className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 font-medium text-blue-800 hover:bg-blue-100 cursor-pointer"
                  >
                    Host: <strong>{selectedPreset.server_host}</strong>
                    <Copy className="w-3 h-3" />
                  </button>
                )}
                {selectedPreset.downloader_code && (
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(
                        selectedPreset.downloader_code!,
                        'Código Downloader'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 font-medium text-blue-800 hover:bg-blue-100 cursor-pointer"
                  >
                    Downloader: <strong>{selectedPreset.downloader_code}</strong>
                    <Copy className="w-3 h-3" />
                  </button>
                )}
                {selectedPreset.dns_stb?.map((dns) => (
                  <button
                    key={dns}
                    type="button"
                    onClick={() => void copyText(dns, 'DNS')}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    DNS: <strong>{dns}</strong>
                    <Copy className="w-3 h-3" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {DEVICES.map((device) => (
          <Button
            key={device.key}
            size="sm"
            className={activeDevice === device.key ? 'brand-button' : undefined}
            variant={activeDevice === device.key ? 'default' : 'outline'}
            onClick={() => setActiveDevice(device.key)}
          >
            <Tv className="w-3.5 h-3.5 mr-1" />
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
                placeholder="Nome do app (ex: ZUXO PLAYER)"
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
              placeholder="Instruções que o Sérgio deve passar ao cliente"
              value={newInstructions}
              onChange={(e) => setNewInstructions(e.target.value)}
              className={fieldClass}
            />
            <Button type="button" variant="outline" onClick={addApp}>
              <Plus className="w-4 h-4 mr-1" />
              Adicionar à lista
            </Button>
          </div>

          {/* Domínio / Host do Servidor */}
          <div className="panel p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-blue-600" />
              <strong className="text-sm text-slate-900">
                Domínio / Host do Servidor
              </strong>
            </div>
            <p className="text-xs text-slate-500">
              Host enviado pelo Sérgio nos aplicativos que pedem URL/DNS do servidor (ex: http://plus.lat ou http://bsinxx.cc).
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
                  placeholder="http://plus.lat"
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