import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { Trophy, Medal } from 'lucide-react';
import { JoseShell } from '@/components/jose-shell';
import { PageHeading, PeriodTabs } from '@/components/jose-common';
import { useJose } from '@/components/jose-provider';
import { type Period, initials, money } from '@/lib/jose-data';
import { joseHead } from '@/lib/jose-head';

const API_BASE = (
  (import.meta.env.VITE_API_URL as string | undefined) ||
  'https://bot-streaming-bot-sigma-apii.celuyv.easypanel.host'
).replace(/\/$/, '');

interface RankingEntry {
  position: number;
  reseller_id: string;
  name: string;
  sales: number;
  tests: number;
  conversion_rate: number;
  is_me: boolean;
}

function mapPeriodToApi(period: Period): string {
  const p = String(period || '').toLowerCase();
  if (p.includes('hoje') || p === 'today') return 'today';
  if (p.includes('7') || p.includes('semana')) return '7d';
  if (p.includes('todo') || p.includes('total') || p === 'all') return 'all';
  return '30d';
}

export const Route = createFileRoute('/_authenticated/ranking')({
  head: () =>
    joseHead(
      'Ranking',
      'Veja os destaques de vendas e atendimento na comunidade Sérgio.'
    ),
  component: Ranking,
});

function Ranking() {
  const [period, setPeriod] = useState<Period>('Mês');
  const { demo } = useJose();
  const [items, setItems] = useState<RankingEntry[]>([]);
  const [myPosition, setMyPosition] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (demo) return;

    const token =
      localStorage.getItem('jose_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('auth_token') ||
      '';

    if (!token) return;

    let cancelled = false;
    setLoading(true);

    fetch(`${API_BASE}/api/ranking?period=${mapPeriodToApi(period)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setItems(Array.isArray(data.ranking) ? data.ranking : []);
        setMyPosition(data.my_position ?? null);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [period, demo]);

  const demoPeople = [
    { name: 'Camila Souza', sales: 9240, rank: 2 },
    { name: 'Bruno Almeida', sales: 12480, rank: 1 },
    { name: 'Thiago Martins', sales: 8750, rank: 3 },
  ];

  // Ordena o pódio visualmente como [2º, 1º, 3º] quando houver 3 ou mais
  const top3 = items.slice(0, 3);
  const podium = top3.length === 3 ? [top3[1], top3[0], top3[2]] : top3;
  const rest = items.slice(3);

  return (
    <JoseShell>
      <PageHeading
        title="Quem faz acontecer, aparece."
        subtitle={
          !demo && myPosition
            ? `Você está em ${myPosition}º lugar no período (${period}).`
            : 'Uma comunidade que cresce junto.'
        }
      />

      <PeriodTabs value={period} onChange={setPeriod} />

      {demo ? (
        <>
          <div className="rank-podium">
            {demoPeople.map((person) => (
              <article
                className={`panel rank-item ${person.rank === 1 ? 'winner' : ''}`}
                key={person.name}
              >
                {person.rank === 1 ? <Trophy size={26} /> : <Medal size={22} />}
                <div className="avatar">{initials(person.name)}</div>
                <h3>{person.name}</h3>
                <p>
                  {person.rank}º lugar · {period}
                </p>
                <strong>{money(person.sales * (period === 'Mês' ? 1 : 0.2))}</strong>
              </article>
            ))}
          </div>
          <section className="panel">
            <div className="section-heading">
              <h2>A revenda em boa companhia</h2>
              <span>RANKING DEMONSTRATIVO</span>
            </div>
            {['Fernanda Silva', 'Diego Rocha', 'Sua revenda', 'Juliana Ribeiro'].map(
              (name, index) => (
                <div className="rank-table-row" key={name}>
                  <span>{index + 4}</span>
                  <span className="avatar">{initials(name)}</span>
                  <div>{name}</div>
                  <strong>
                    {money((7420 - index * 780) * (period === 'Mês' ? 1 : 0.2))}
                  </strong>
                </div>
              )
            )}
          </section>
        </>
      ) : loading ? (
        <div className="empty-state">
          <Trophy size={35} />
          <h2>Carregando ranking...</h2>
          <p>Buscando os resultados verificados da comunidade.</p>
        </div>
      ) : items.length > 0 ? (
        <>
          <div className="rank-podium">
            {podium.map((person) => (
              <article
                className={`panel rank-item ${person.position === 1 ? 'winner' : ''}`}
                key={person.reseller_id}
              >
                {person.position === 1 ? <Trophy size={26} /> : <Medal size={22} />}
                <div className="avatar">{initials(person.name)}</div>
                <h3>
                  {person.name} {person.is_me ? '(Você)' : ''}
                </h3>
                <p>
                  {person.position}º lugar · {person.tests} testes ({person.conversion_rate}%)
                </p>
                <strong>
                  {person.sales} {person.sales === 1 ? 'venda' : 'vendas'}
                </strong>
              </article>
            ))}
          </div>

          {rest.length > 0 && (
            <section className="panel">
              <div className="section-heading">
                <h2>A revenda em boa companhia</h2>
                <span>RANKING AO VIVO</span>
              </div>
              {rest.map((person) => (
                <div className="rank-table-row" key={person.reseller_id}>
                  <span>{person.position}</span>
                  <span className="avatar">{initials(person.name)}</span>
                  <div>
                    {person.name} {person.is_me ? '(Você)' : ''}
                  </div>
                  <strong>
                    {person.sales} {person.sales === 1 ? 'venda' : 'vendas'}
                  </strong>
                </div>
              ))}
            </section>
          )}
        </>
      ) : (
        <div className="empty-state">
          <Trophy size={35} />
          <h2>Seu próximo nível está chegando.</h2>
          <p>O ranking será preenchido quando houver vendas verificadas.</p>
        </div>
      )}
    </JoseShell>
  );
}