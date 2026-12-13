import React, { useCallback, useEffect, useState } from 'react';

const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
  'https://bot-streaming-jose-api.celuyv.easypanel.host';

type DrePeriod = 'today' | 'yesterday' | '7d' | '30d' | 'all';
type ExpenseCategory = 'ads' | 'infra' | 'other';

interface DreSale {
  payment_id: string;
  plan_label: string;
  type: string;
  amount: number;
  months: number;
  screens: number;
  created_at: string;
  client_name?: string | null;
  natv_username?: string | null;
}

interface DreExpense {
  id: string;
  category: ExpenseCategory;
  amount: number;
  description: string;
  expense_date: string;
  created_at: string;
}

interface DreResponse {
  period: string;
  range: { start: string; end: string };
  wallet: {
    balance: number;
    is_vip: boolean;
    trial?: { active: boolean; remainingSeconds: number };
    recharged_period: number;
    total_recharged_all_time: number;
    total_spent_all_time: number;
  };
  dre: {
    gross_sales: number;
    sales_count: number;
    discounts: number;
    net_revenue: number;
    credits_used: number;
    credit_unit_cost: number;
    credits_cost: number;
    ad_spend: number;
    jose_infra_cost: number;
    other_expenses: number;
    total_costs: number;
    net_profit: number;
    profit_margin_pct: number;
    roas: number;
    roas_label: string;
    jose_breakdown: {
      replies: number;
      tests: number;
      activations: number;
      extra_infra: number;
      replies_count: number;
      tests_count: number;
      activations_count: number;
    };
  };
  sales: DreSale[];
  expenses: DreExpense[];
}

interface ResellerDrePanelProps {
  onRechargeClick?: () => void;
}

function formatBRL(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(value || 0));
}

function formatSignedBRL(value: number, forceNegative = false) {
  const num = Number(value || 0);
  if (forceNegative) {
    return num === 0 ? formatBRL(0) : `-${formatBRL(Math.abs(num))}`;
  }
  return num < 0 ? `-${formatBRL(Math.abs(num))}` : formatBRL(num);
}

function formatShortDate(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso.includes('T') ? iso : `${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: iso.includes('T') ? '2-digit' : undefined,
    minute: iso.includes('T') ? '2-digit' : undefined,
  }).format(d);
}

function getTodayISO() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function getAuthToken() {
  return (
    localStorage.getItem('jose_token') ||
    localStorage.getItem('token') ||
    localStorage.getItem('auth_token') ||
    ''
  );
}

const PERIOD_OPTIONS: Array<{ key: DrePeriod; label: string }> = [
  { key: 'today', label: 'Hoje' },
  { key: 'yesterday', label: 'Ontem' },
  { key: '7d', label: '7 dias' },
  { key: '30d', label: '30 dias' },
  { key: 'all', label: 'Tudo' },
];

const EXPENSE_CATEGORY_LABEL: Record<ExpenseCategory, string> = {
  ads: 'Anúncios / Meta Ads',
  infra: 'Infra extra',
  other: 'Outros',
};

export function ResellerDrePanel({ onRechargeClick }: ResellerDrePanelProps) {
  const [period, setPeriod] = useState<DrePeriod>('30d');
  const [customDate, setCustomDate] = useState('');
  const [data, setData] = useState<DreResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Configuração de custo unitário do crédito NATV
  const [creditCostInput, setCreditCostInput] = useState('');
  const [savingCreditCost, setSavingCreditCost] = useState(false);

  // Formulário de lançamento de despesa (anúncios / infra / outros)
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('ads');
  const [expAmount, setExpAmount] = useState('');
  const [expDescription, setExpDescription] = useState('');
  const [expDate, setExpDate] = useState(getTodayISO());
  const [savingExpense, setSavingExpense] = useState(false);
  const [deletingExpenseId, setDeletingExpenseId] = useState<string | null>(null);

  // Detalhamento expansível do custo do José
  const [showJoseDetail, setShowJoseDetail] = useState(false);

  const loadDre = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setError('Sessão expirada. Faça login novamente.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const qs = customDate
        ? `date=${encodeURIComponent(customDate)}`
        : `period=${encodeURIComponent(period)}`;
      const res = await fetch(`${API_BASE}/api/dre?${qs}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || 'Erro ao carregar DRE.');
      }
      setData(json as DreResponse);
      setCreditCostInput(
        String(Number(json?.dre?.credit_unit_cost || 0).toFixed(2)).replace('.', ',')
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar DRE.');
    } finally {
      setLoading(false);
    }
  }, [period, customDate]);

  useEffect(() => {
    loadDre();
  }, [loadDre]);

  function flashMessage(msg: string) {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3000);
  }

  async function handleSaveCreditCost(e: React.FormEvent) {
    e.preventDefault();
    const token = getAuthToken();
    if (!token) return;

    const parsed = Number(creditCostInput.replace(',', '.').trim());
    if (!Number.isFinite(parsed) || parsed < 0) {
      setError('Informe um custo de crédito válido (ex: 8,00).');
      return;
    }

    setSavingCreditCost(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/dre/config`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ credit_unit_cost: parsed }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Erro ao salvar custo de crédito.');
      flashMessage('Custo do crédito atualizado.');
      await loadDre();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar custo.');
    } finally {
      setSavingCreditCost(false);
    }
  }

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    const token = getAuthToken();
    if (!token) return;

    const parsed = Number(expAmount.replace(',', '.').trim());
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError('Informe um valor de gasto maior que zero.');
      return;
    }

    setSavingExpense(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/dre/expenses`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          category: expCategory,
          amount: parsed,
          description: expDescription.trim() || undefined,
          expense_date: expDate || getTodayISO(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Erro ao lançar gasto.');

      setExpAmount('');
      setExpDescription('');
      flashMessage('Gasto lançado no DRE.');
      await loadDre();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao lançar gasto.');
    } finally {
      setSavingExpense(false);
    }
  }

  async function handleDeleteExpense(expenseId: string) {
    const token = getAuthToken();
    if (!token) return;

    setDeletingExpenseId(expenseId);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/dre/expenses/${encodeURIComponent(expenseId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Erro ao remover lançamento.');
      flashMessage('Lançamento removido.');
      await loadDre();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao remover lançamento.');
    } finally {
      setDeletingExpenseId(null);
    }
  }

  const dre = data?.dre;
  const wallet = data?.wallet;
  const isProfitPositive = (dre?.net_profit ?? 0) >= 0;

  return (
    <div className="space-y-4 text-zinc-100">
      {/* Cabeçalho + Carteira José + Filtros de Período */}
      <section className="rounded-2xl border border-white/10 bg-[#131a22] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white">DRE da Revenda</h2>
            <p className="text-xs text-zinc-400">
              Vendas Pix, créditos, anúncios e custo do José + infra
            </p>
          </div>

          {onRechargeClick && (
            <button
              type="button"
              onClick={onRechargeClick}
              className="rounded-xl bg-gradient-to-r from-fuchsia-600 to-purple-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:opacity-95 active:scale-95 transition"
            >
              Recarregar Carteira
            </button>
          )}
        </div>

        {/* Filtros de período + data específica */}
        <div className="flex flex-wrap items-center gap-2">
          {PERIOD_OPTIONS.map((opt) => {
            const active = !customDate && period === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  setCustomDate('');
                  setPeriod(opt.key);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition border ${
                  active
                    ? 'border-amber-400 bg-amber-400 text-black'
                    : 'border-white/10 bg-[#0b0f14] text-zinc-300 hover:border-white/25'
                }`}
              >
                {opt.label}
              </button>
            );
          })}

          <div className="flex items-center gap-1.5 ml-auto">
            <input
              type="date"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              aria-label="Filtrar por dia específico"
              className="rounded-lg border border-white/10 bg-[#0b0f14] px-2.5 py-1.5 text-xs text-zinc-200 outline-none focus:border-amber-400"
            />
            {customDate && (
              <button
                type="button"
                onClick={() => setCustomDate('')}
                className="rounded-lg border border-white/10 px-2 py-1.5 text-xs text-zinc-400 hover:text-white"
              >
                Limpar
              </button>
            )}
          </div>
        </div>

        {/* Cards rápidos da Carteira José (já colocado vs já gasto) */}
        {wallet && (
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-white/10 bg-[#0b0f14] p-3">
              <div className="text-[11px] text-zinc-400">Saldo Carteira</div>
              <div className="mt-1 text-sm font-bold text-amber-400">
                {wallet.is_vip ? 'VIP Ilimitado' : formatBRL(wallet.balance)}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0b0f14] p-3">
              <div className="text-[11px] text-zinc-400">Já colocado (geral)</div>
              <div className="mt-1 text-sm font-bold text-emerald-400">
                {formatBRL(wallet.total_recharged_all_time)}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0b0f14] p-3">
              <div className="text-[11px] text-zinc-400">Gasto José (geral)</div>
              <div className="mt-1 text-sm font-bold text-rose-400">
                {formatSignedBRL(wallet.total_spent_all_time, true)}
              </div>
            </div>
          </div>
        )}
      </section>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}
      {feedback && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
          {feedback}
        </div>
      )}

      {/* Demonstrativo DRE + ROAS */}
      <section className="rounded-2xl border border-white/10 bg-[#131a22] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white">Demonstrativo de Resultado</h3>
            {data?.range && (
              <span className="text-[11px] text-zinc-400">
                {data.range.start} até {data.range.end}
              </span>
            )}
          </div>

          {dre && (
            <div className="text-right">
              <span className="inline-block rounded-lg border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-xs font-bold text-amber-400">
                {dre.roas_label}
              </span>
              <div className="mt-0.5 text-[11px] text-zinc-400">
                Margem: {dre.profit_margin_pct.toFixed(1)}%
              </div>
            </div>
          )}
        </div>

        {loading && !dre ? (
          <p className="py-6 text-center text-xs text-zinc-400">Calculando DRE...</p>
        ) : dre ? (
          <div className="divide-y divide-white/5 text-sm">
            <div className="flex items-center justify-between py-2.5">
              <span className="text-zinc-300">
                Vendas brutas <span className="text-xs text-zinc-500">({dre.sales_count})</span>
              </span>
              <span className="font-semibold text-white">{formatBRL(dre.gross_sales)}</span>
            </div>

            <div className="flex items-center justify-between py-2.5">
              <span className="text-zinc-400">Descontos</span>
              <span className="text-zinc-400">{formatBRL(dre.discounts)}</span>
            </div>

            <div className="flex items-center justify-between py-2.5">
              <span className="font-medium text-zinc-200">Receita líquida</span>
              <span className="font-semibold text-white">{formatBRL(dre.net_revenue)}</span>
            </div>

            <div className="flex items-center justify-between py-2.5">
              <span className="text-zinc-400">
                Custo de créditos{' '}
                <span className="text-xs text-zinc-500">
                  ({dre.credits_used} × {formatBRL(dre.credit_unit_cost)})
                </span>
              </span>
              <span className="text-zinc-300">{formatSignedBRL(dre.credits_cost, true)}</span>
            </div>

            <div className="flex items-center justify-between py-2.5">
              <span className="text-zinc-400">Gasto com anúncios</span>
              <span className="text-zinc-300">{formatSignedBRL(dre.ad_spend, true)}</span>
            </div>

            <div className="py-2.5">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowJoseDetail((v) => !v)}
                  className="text-left text-zinc-400 hover:text-zinc-200 transition"
                >
                  Custo José + infra{' '}
                  <span className="text-[11px] text-amber-400">
                    {showJoseDetail ? '(ocultar)' : '(detalhes)'}
                  </span>
                </button>
                <span className="text-zinc-300">{formatSignedBRL(dre.jose_infra_cost, true)}</span>
              </div>

              {showJoseDetail && (
                <div className="mt-2 rounded-xl bg-[#0b0f14] p-2.5 space-y-1 text-xs text-zinc-400">
                  <div className="flex justify-between">
                    <span>Respostas IA ({dre.jose_breakdown.replies_count})</span>
                    <span>{formatSignedBRL(dre.jose_breakdown.replies, true)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Testes gerados ({dre.jose_breakdown.tests_count})</span>
                    <span>{formatSignedBRL(dre.jose_breakdown.tests, true)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Ativações ({dre.jose_breakdown.activations_count})</span>
                    <span>{formatSignedBRL(dre.jose_breakdown.activations, true)}</span>
                  </div>
                  {dre.jose_breakdown.extra_infra > 0 && (
                    <div className="flex justify-between">
                      <span>Infra extra lançada</span>
                      <span>{formatSignedBRL(dre.jose_breakdown.extra_infra, true)}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {dre.other_expenses > 0 && (
              <div className="flex items-center justify-between py-2.5">
                <span className="text-zinc-400">Outras despesas</span>
                <span className="text-zinc-300">{formatSignedBRL(dre.other_expenses, true)}</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-3">
              <span className="font-bold text-white">Lucro líquido</span>
              <span
                className={`text-base font-extrabold ${
                  isProfitPositive ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {formatSignedBRL(dre.net_profit)}
              </span>
            </div>
          </div>
        ) : null}
      </section>

      {/* Configuração do Custo de Crédito + Lançamento de Anúncios/Despesas */}
      <div className="grid gap-4 md:grid-cols-2">
        <form
          onSubmit={handleSaveCreditCost}
          className="rounded-2xl border border-white/10 bg-[#131a22] p-4 space-y-3"
        >
          <div>
            <h3 className="text-sm font-bold text-white">Custo do Crédito NATV</h3>
            <p className="text-xs text-zinc-400">
              Valor pago por crédito (multiplicado por meses × telas).
            </p>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              inputMode="decimal"
              placeholder="Ex: 8,00"
              value={creditCostInput}
              onChange={(e) => setCreditCostInput(e.target.value)}
              className="flex-1 rounded-xl border border-white/10 bg-[#0b0f14] px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              disabled={savingCreditCost}
              className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-black hover:bg-amber-300 disabled:opacity-50"
            >
              {savingCreditCost ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>

        <form
          onSubmit={handleAddExpense}
          className="rounded-2xl border border-white/10 bg-[#131a22] p-4 space-y-3"
        >
          <div>
            <h3 className="text-sm font-bold text-white">Lançar Gasto (Anúncios / Infra)</h3>
            <p className="text-xs text-zinc-400">
              Usado para calcular o lucro líquido e o ROAS do período.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={expCategory}
              onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
              className="rounded-xl border border-white/10 bg-[#0b0f14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
            >
              <option value="ads">Anúncios / Meta Ads</option>
              <option value="infra">Infra extra</option>
              <option value="other">Outros</option>
            </select>

            <input
              type="date"
              value={expDate}
              onChange={(e) => setExpDate(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#0b0f14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              inputMode="decimal"
              placeholder="Valor (ex: 50,00)"
              value={expAmount}
              onChange={(e) => setExpAmount(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#0b0f14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
            />
            <input
              type="text"
              placeholder="Descrição (opcional)"
              value={expDescription}
              onChange={(e) => setExpDescription(e.target.value)}
              className="col-span-2 rounded-xl border border-white/10 bg-[#0b0f14] px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
            />
          </div>

          <button
            type="submit"
            disabled={savingExpense}
            className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-bold text-black hover:bg-emerald-400 disabled:opacity-50"
          >
            {savingExpense ? 'Lançando...' : '+ Lançar gasto'}
          </button>
        </form>
      </div>

      {/* Lista de Gastos Lançados no Período */}
      {data && data.expenses.length > 0 && (
        <section className="rounded-2xl border border-white/10 bg-[#131a22] p-4 space-y-2">
          <h3 className="text-sm font-bold text-white">Gastos lançados no período</h3>
          <div className="divide-y divide-white/5">
            {data.expenses.map((exp) => (
              <div
                key={exp.id}
                className="flex items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium text-zinc-200">{exp.description}</div>
                  <div className="text-[11px] text-zinc-500">
                    {EXPENSE_CATEGORY_LABEL[exp.category] || exp.category} ·{' '}
                    {formatShortDate(exp.expense_date)}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-semibold text-rose-400">
                    {formatSignedBRL(exp.amount, true)}
                  </span>
                  <button
                    type="button"
                    disabled={deletingExpenseId === exp.id}
                    onClick={() => handleDeleteExpense(exp.id)}
                    className="rounded-lg border border-white/10 px-2 py-1 text-[11px] text-zinc-400 hover:border-rose-500/50 hover:text-rose-300"
                  >
                    {deletingExpenseId === exp.id ? '...' : 'Excluir'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tabela de Vendas: PLANO | TIPO | VALOR */}
      <section className="rounded-2xl border border-white/10 bg-[#131a22] p-4 space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Vendas do período</h3>
          <span className="text-xs text-zinc-400">{data?.sales.length || 0} registro(s)</span>
        </div>

        <div className="grid grid-cols-12 gap-2 border-b border-white/10 pb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
          <span className="col-span-6">PLANO</span>
          <span className="col-span-3">TIPO</span>
          <span className="col-span-3 text-right">VALOR</span>
        </div>

        {!data?.sales.length ? (
          <p className="py-5 text-center text-xs text-zinc-500">
            Nenhuma venda registrada neste período.
          </p>
        ) : (
          <div className="divide-y divide-white/5">
            {data.sales.map((sale) => (
              <div
                key={sale.payment_id}
                className="grid grid-cols-12 items-center gap-2 py-2.5 text-xs"
              >
                <div className="col-span-6 min-w-0">
                  <div className="truncate font-medium text-zinc-100">{sale.plan_label}</div>
                  <div className="truncate text-[11px] text-zinc-500">
                    {sale.client_name || sale.natv_username || 'Cliente'} ·{' '}
                    {formatShortDate(sale.created_at)}
                  </div>
                </div>
                <span className="col-span-3 text-zinc-400">{sale.type}</span>
                <span className="col-span-3 text-right font-semibold text-emerald-400">
                  {formatBRL(sale.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default ResellerDrePanel;