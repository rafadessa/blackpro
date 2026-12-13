import { useEffect, useState } from 'react';
import { Copy, Film, Tv, Trophy, RefreshCw, Flame } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useJose } from './jose-provider';
import { toast } from 'sonner';

const API_URL = (
  (import.meta.env.VITE_API_URL as string | undefined) ||
  'https://bot-streaming-bot-sigma-apii.celuyv.easypanel.host'
).replace(/\/$/, '');

type VodItem = {
  id: string;
  title: string;
  cover: string;
  added: string;
  rating?: number;
};

type GameItem = {
  id: string;
  league: string;
  home: string;
  away: string;
  time: string;
  channels?: string;
  status: string;
};

type TabKey = 'jogos' | 'top10_filmes' | 'top10_series' | 'filmes' | 'series';

export function JoseNovidades() {
  const jose = useJose() as any;
  const [tab, setTab] = useState<TabKey>('jogos');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filmes, setFilmes] = useState<VodItem[]>([]);
  const [series, setSeries] = useState<VodItem[]>([]);
  const [top10Filmes, setTop10Filmes] = useState<VodItem[]>([]);
  const [top10Series, setTop10Series] = useState<VodItem[]>([]);
  const [jogos, setJogos] = useState<GameItem[]>([]);
  const [gameDate, setGameDate] = useState('');

  const getToken = () =>
    jose?.token ||
    localStorage.getItem('jose_token') ||
    localStorage.getItem('token') ||
    '';

  async function loadData() {
    setLoading(true);
    setError('');
    try {
      const headers = { Authorization: `Bearer ${getToken()}` };
      const [vodRes, gamesRes] = await Promise.all([
        fetch(`${API_URL}/api/novidades/vod`, { headers }),
        fetch(`${API_URL}/api/novidades/jogos`, { headers }),
      ]);
      if (vodRes.ok) {
        const v = await vodRes.json();
        setFilmes(v.filmes || []);
        setSeries(v.series || []);
        setTop10Filmes(v.top10_filmes || []);
        setTop10Series(v.top10_series || []);
      }
      if (gamesRes.ok) {
        const g = await gamesRes.json();
        setJogos(g.jogos || []);
        setGameDate(g.date || '');
      }
    } catch {
      setError('Erro ao carregar novidades.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  async function copyList() {
    let text = '';

    if (tab === 'jogos') {
      text =
        `⚽ *JOGOS DE HOJE (${gameDate})*\n\n` +
        jogos
          .map(
            (j) =>
              `🕐 ${j.time} - *${j.home} x ${j.away}*\n🏆 ${j.league}${
                j.channels ? `\n📺 Onde assistir: ${j.channels}` : ''
              }`
          )
          .join('\n\n');
    } else if (tab === 'top10_filmes') {
      text =
        `🔥 *TOP 10 FILMES MAIS VISTOS*\n\n` +
        top10Filmes.map((f, i) => `${i + 1}º ${f.title}`).join('\n');
    } else if (tab === 'top10_series') {
      text =
        `🔥 *TOP 10 SÉRIES MAIS VISTAS*\n\n` +
        top10Series.map((s, i) => `${i + 1}º ${s.title}`).join('\n');
    } else if (tab === 'filmes') {
      text =
        `🎬 *FILMES ADICIONADOS*\n\n` +
        filmes.map((f) => `• ${f.title}`).join('\n');
    } else {
      text =
        `📺 *SÉRIES ADICIONADAS*\n\n` +
        series.map((s) => `• ${s.title}`).join('\n');
    }

    try {
      await navigator.clipboard.writeText(text);
      toast.success('Lista copiada para o WhatsApp!');
    } catch {
      toast.error('Não foi possível copiar.');
    }
  }

  const currentVodList =
    tab === 'top10_filmes'
      ? top10Filmes
      : tab === 'top10_series'
      ? top10Series
      : tab === 'filmes'
      ? filmes
      : series;

  const isTopTab = tab === 'top10_filmes' || tab === 'top10_series';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <Button
            variant={tab === 'jogos' ? 'active' : 'outline'}
            className={tab === 'jogos' ? 'brand-button' : undefined}
            onClick={() => setTab('jogos')}
          >
            <Trophy size={15} /> Jogos ({jogos.length})
          </Button>
          <Button
            variant={tab === 'top10_filmes' ? 'active' : 'outline'}
            className={tab === 'top10_filmes' ? 'brand-button' : undefined}
            onClick={() => setTab('top10_filmes')}
          >
            <Flame size={15} /> Top 10 Filmes
          </Button>
          <Button
            variant={tab === 'top10_series' ? 'active' : 'outline'}
            className={tab === 'top10_series' ? 'brand-button' : undefined}
            onClick={() => setTab('top10_series')}
          >
            <Flame size={15} /> Top 10 Séries
          </Button>
          <Button
            variant={tab === 'filmes' ? 'active' : 'outline'}
            className={tab === 'filmes' ? 'brand-button' : undefined}
            onClick={() => setTab('filmes')}
          >
            <Film size={15} /> Filmes
          </Button>
          <Button
            variant={tab === 'series' ? 'active' : 'outline'}
            className={tab === 'series' ? 'brand-button' : undefined}
            onClick={() => setTab('series')}
          >
            <Tv size={15} /> Séries
          </Button>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" onClick={copyList}>
            <Copy size={15} /> Copiar
          </Button>
          <Button variant="outline" onClick={loadData} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </Button>
        </div>
      </div>

      {error && <p className="error-text">{error}</p>}

      {loading ? (
        <p className="form-note">Carregando novidades...</p>
      ) : tab === 'jogos' ? (
        jogos.length === 0 ? (
          <p className="form-note">Nenhum jogo encontrado para hoje.</p>
        ) : (
          <div className="space-y-2">
            {jogos.map((j) => (
              <div
                key={j.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3"
              >
                <div className="space-y-0.5">
                  <p className="text-xs text-slate-500">{j.league}</p>
                  <p className="font-semibold text-slate-900">
                    {j.home} x {j.away}
                  </p>
                  {j.channels && (
                    <p className="text-xs font-medium text-blue-600">
                      📺 {j.channels}
                    </p>
                  )}
                </div>
                <span className="font-bold text-sm text-blue-700 shrink-0">
                  {j.time}
                </span>
              </div>
            ))}
          </div>
        )
      ) : currentVodList.length === 0 ? (
        <p className="form-note">Nenhum título encontrado no momento.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {currentVodList.map((item, index) => (
            <div
              key={item.id}
              className="relative overflow-hidden rounded-lg border border-slate-200 bg-white"
            >
              {isTopTab && (
                <span className="absolute left-2 top-2 rounded bg-blue-600 px-2 py-0.5 text-xs font-bold text-white shadow">
                  {index + 1}º
                </span>
              )}
              {item.cover && (
                <img
                  src={item.cover}
                  alt={item.title}
                  className="h-44 w-full object-cover"
                  loading="lazy"
                />
              )}
              <div className="p-2">
                <p className="truncate text-sm font-medium text-slate-900">
                  {item.title}
                </p>
                {item.added && (
                  <p className="text-xs text-slate-500">{item.added}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}