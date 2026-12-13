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
  const fieldClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none';

  return (
    <JoseShell>
      <PageHeading
        title="Apps e ordem de indicação."
        subtitle="Escolha quais aplicativos o Sérgio indica primeiro em cada TV."
      />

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