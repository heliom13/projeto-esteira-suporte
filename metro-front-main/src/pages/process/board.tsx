import React, { useEffect, useState } from 'react';
import { Select, Spin, Table } from 'antd';
import {
    AppstoreOutlined,
    BankOutlined,
    CheckCircleOutlined,
    ClockCircleOutlined,
    EditOutlined,
    HomeOutlined,
    InboxOutlined,
    SyncOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { ProcessService } from '../../services/process';
import { AuthService } from '../../services/auth';
import moment from 'moment';
import 'moment/locale/pt-br';

moment.locale('pt-br');


type User = { id: number; name: string; username: string };

type ProcessProps = {
    id: number;
    status: string;
    nameUser: string;
    userId: number;
    createdAt: any;
    client: { name: string };
    externalId: string;
    stepCurrent: {
        description: string;
        deadline: any;
        flow: string;
        step: { description: string };
    };
    existInvoice: boolean;
    property: { description: string };
};

// cores do sistema (Apple)
const COR = {
    azul: '#007AFF',
    verde: '#34C759',
    laranja: '#FF9500',
    vermelho: '#FF3B30',
};

const GROUP_COLORS = [
    '#007AFF', '#AF52DE', '#FF9500', '#34C759',
    '#FF2D55', '#5AC8FA', '#5856D6', '#30B0C7',
];

const STATUS_MAP: Record<string, { bg: string; label: string }> = {
    ACTIVE:    { bg: '#34C759', label: 'Ativo' },
    SOLD:      { bg: '#007AFF', label: 'Concluído' },
    CANCELLED: { bg: '#FF3B30', label: 'Cancelado' },
};

function getDeadlineColor(createdAt: any, deadline: number, status: string): string {
    if (status === 'SOLD') return COR.azul;
    const days = moment().diff(moment(createdAt), 'days');
    if (days > deadline)           return COR.vermelho;
    if (days > deadline * 0.8)     return COR.laranja;
    return COR.verde;
}

const isRegularizacaoFlow = (flowType: string) =>
    (flowType || "").toLowerCase().includes("regulariz");

const Board: React.FC = () => {
    const [loading, setLoading]       = useState(false);
    const [processes, setProcesses]   = useState<ProcessProps[]>([]);
    const [users, setUsers]           = useState<User[]>([]);
    const [editingId, setEditingId]   = useState<number | null>(null);
    const [saving, setSaving]         = useState<number | null>(null);
    const [statusFilter, setStatusFilter] = useState<string | null>(null);
    const [aba, setAba] = useState('resumo');
    const navigate = useNavigate();

    useEffect(() => {
        setLoading(true);
        ProcessService.getProcess()
            .then(res => { setProcesses(res.data); setLoading(false); })
            .catch(() => setLoading(false));
        AuthService.findAll().then(res => setUsers(res.data)).catch(() => {});
    }, []);

    const handleResponsibleChange = async (processId: number, userId: number) => {
        setSaving(processId);
        try {
            await ProcessService.changeResponsible(processId, userId);
            const chosen = users.find(u => u.id === userId);
            setProcesses(prev => prev.map(p =>
                p.id === processId
                    ? { ...p, nameUser: chosen?.name ?? chosen?.username ?? p.nameUser, userId }
                    : p
            ));
        } catch {
        } finally {
            setSaving(null);
            setEditingId(null);
        }
    };

    const financiamentoProcesses = processes.filter(
        p => !isRegularizacaoFlow(p.stepCurrent?.flow || "")
    );

    const groups = financiamentoProcesses.reduce<Record<string, ProcessProps[]>>((acc, p) => {
        const flow = p.stepCurrent?.flow || 'Sem Fluxo';
        if (!acc[flow]) acc[flow] = [];
        acc[flow].push(p);
        return acc;
    }, {});

    const kanbanColumns = financiamentoProcesses.reduce<Record<string, ProcessProps[]>>((acc, p) => {
        const etapa = p.stepCurrent?.step?.description || p.stepCurrent?.description || 'Sem Etapa';
        if (!acc[etapa]) acc[etapa] = [];
        acc[etapa].push(p);
        return acc;
    }, {});

    const stats = {
        total: financiamentoProcesses.length,
        ativos: financiamentoProcesses.filter(p => p.status === 'ACTIVE').length,
        concluidos: financiamentoProcesses.filter(p => p.status === 'SOLD').length,
        cancelados: financiamentoProcesses.filter(p => p.status === 'CANCELLED').length,
        atrasados: financiamentoProcesses.filter(p => {
            const days = moment().diff(moment(p.createdAt), 'days');
            return p.status === 'ACTIVE' && days > (p.stepCurrent?.deadline ?? 0);
        }).length,
    };

    const getFilteredProcesses = () => {
        if (!statusFilter) return financiamentoProcesses;
        if (statusFilter === 'total') return financiamentoProcesses;
        if (statusFilter === 'ativos') return financiamentoProcesses.filter(p => p.status === 'ACTIVE');
        if (statusFilter === 'concluidos') return financiamentoProcesses.filter(p => p.status === 'SOLD');
        if (statusFilter === 'atrasados') return financiamentoProcesses.filter(p => {
            const days = moment().diff(moment(p.createdAt), 'days');
            return p.status === 'ACTIVE' && days > (p.stepCurrent?.deadline ?? 0);
        });
        return financiamentoProcesses;
    };

    const resumoTableData = getFilteredProcesses().map(p => ({
        key: p.id,
        id: p.id,
        cliente: p.client?.name,
        imovel: p.property?.description,
        fluxo: p.stepCurrent?.flow,
        etapa: p.stepCurrent?.step?.description || p.stepCurrent?.description,
        responsavel: p.nameUser,
        status: p.status,
        dias: moment().diff(moment(p.createdAt), 'days'),
        prazo: p.stepCurrent?.deadline,
    }));

    const ABAS = [
        { key: 'resumo', label: 'Resumo' },
        { key: 'detalhado', label: 'Detalhado' },
        { key: 'kanban', label: 'Kanban' },
    ];

    const CARTOES = [
        { key: 'total', label: 'Total de processos', valor: stats.total, cor: '#007AFF', icone: <AppstoreOutlined /> },
        { key: 'ativos', label: 'Em andamento', valor: stats.ativos, cor: '#FF9500', icone: <SyncOutlined /> },
        { key: 'concluidos', label: 'Concluídos', valor: stats.concluidos, cor: '#34C759', icone: <CheckCircleOutlined /> },
        { key: 'atrasados', label: 'Atrasados', valor: stats.atrasados, cor: '#FF3B30', icone: <ClockCircleOutlined /> },
    ];

    const legenda = (
        <div className="bd-legenda">
            {[
                { color: COR.verde, label: 'No prazo' },
                { color: COR.laranja, label: 'Atenção (mais de 80% do prazo)' },
                { color: COR.vermelho, label: 'Atrasado' },
                { color: COR.azul, label: 'Concluído' },
            ].map(({ color, label }) => (
                <span key={label}><i style={{ background: color }} />{label}</span>
            ))}
        </div>
    );

    const vazio = (
        <div className="bd-vazio">
            <InboxOutlined />
            <div>Nenhum processo encontrado</div>
        </div>
    );

    return (
        <Spin spinning={loading} tip="Carregando...">
            <style>{CSS_BOARD}</style>
            <div className="bd-topo">
                <div>
                    <h1 className="ap-titulo-grande">Esteira de Processos</h1>
                    <div className="ap-subtitulo" style={{ marginBottom: 0 }}>
                        {stats.total} {stats.total === 1 ? 'processo' : 'processos'} de financiamento
                        {stats.atrasados > 0 ? <> · <span style={{ color: COR.vermelho }}>{stats.atrasados} {stats.atrasados === 1 ? 'atrasado' : 'atrasados'}</span></> : null}
                    </div>
                </div>
                <div className="bd-seg" role="tablist" style={{ ['--i' as any]: ABAS.findIndex(a => a.key === aba), ['--n' as any]: ABAS.length }}>
                    {ABAS.map(a => (
                        <button
                            key={a.key}
                            type="button"
                            role="tab"
                            aria-selected={aba === a.key}
                            className={aba === a.key ? 'on' : ''}
                            onClick={() => setAba(a.key)}
                        >
                            {a.label}
                        </button>
                    ))}
                </div>
            </div>

            {aba === 'resumo' && (
                <div key="resumo" className="bd-troca">
                    <div className="bd-cartoes">
                        {CARTOES.map(c => {
                            const ativo = statusFilter === c.key;
                            return (
                                <button
                                    key={c.key}
                                    type="button"
                                    className={`bd-cartao${ativo ? ' on' : ''}`}
                                    style={{ ['--c' as any]: c.cor }}
                                    onClick={() => setStatusFilter(ativo ? null : c.key)}
                                >
                                    <span className="bd-cartao-icone">{c.icone}</span>
                                    <span className="bd-cartao-valor">{c.valor}</span>
                                    <span className="bd-cartao-rotulo">{c.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="bd-secao">
                        <span>Todos os processos</span>
                        {statusFilter && statusFilter !== 'total' ? (
                            <button type="button" className="bd-limpar" onClick={() => setStatusFilter(null)}>
                                Limpar filtro
                            </button>
                        ) : null}
                    </div>
                    <Table
                        size="middle"
                        dataSource={resumoTableData}
                        pagination={{ pageSize: 20, hideOnSinglePage: true }}
                        onRow={(r: any) => ({ onClick: () => navigate(`/processos/mudar-etapa/${r.id}`), style: { cursor: 'pointer' } })}
                        locale={{ emptyText: vazio }}
                        columns={[
                            { title: 'ID', dataIndex: 'id', width: 70, render: (id: number) => <span className="bd-mono">#{id}</span> },
                            { title: 'Cliente', dataIndex: 'cliente', render: (v: string) => <strong>{v || '—'}</strong> },
                            { title: 'Imóvel', dataIndex: 'imovel', render: (v: string) => v || '—' },
                            { title: 'Fluxo', dataIndex: 'fluxo', width: 140 },
                            { title: 'Etapa', dataIndex: 'etapa', width: 180, render: (v: string) => v ? <span className="bd-etapa">{v}</span> : '—' },
                            { title: 'Responsável', dataIndex: 'responsavel', width: 170, render: (v: string) => <Pessoa nome={v} /> },
                            { title: 'Dias', dataIndex: 'dias', width: 70, render: (dias: number) => <strong>{dias}d</strong> },
                            { title: 'Prazo', dataIndex: 'prazo', width: 70, render: (prazo: number) => `${prazo ?? 0}d` },
                            {
                                title: 'Status',
                                dataIndex: 'status',
                                width: 120,
                                render: (status: string) => {
                                    const statusInfo = STATUS_MAP[status] ?? { bg: '#8E8E93', label: status };
                                    return <Pilula cor={statusInfo.bg}>{statusInfo.label}</Pilula>;
                                },
                            },
                        ]}
                    />
                </div>
            )}

            {aba === 'detalhado' && (
                <div key="detalhado" className="bd-troca">
                    {Object.entries(groups).map(([flow, items], gi) => {
                        const color = GROUP_COLORS[gi % GROUP_COLORS.length];
                        return (
                            <section key={flow} className="bd-grupo">
                                <div className="bd-grupo-topo">
                                    <i style={{ background: color }} />
                                    <span>{flow}</span>
                                    <em>{items.length}</em>
                                </div>
                                <div className="bd-tabela-caixa">
                                    <table className="bd-tabela">
                                        <thead>
                                            <tr>
                                                <th>Cliente</th>
                                                <th>Imóvel</th>
                                                <th>Etapa atual</th>
                                                <th>Responsável</th>
                                                <th>Prazo</th>
                                                <th>Dias em aberto</th>
                                                <th>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {items.map(p => {
                                                const deadline   = p.stepCurrent?.deadline ?? 0;
                                                const daysOpen   = moment().diff(moment(p.createdAt), 'days');
                                                const dlColor    = getDeadlineColor(p.createdAt, deadline, p.status);
                                                const statusInfo = STATUS_MAP[p.status] ?? { bg: '#8E8E93', label: p.status };
                                                const isEditing  = editingId === p.id;
                                                const isSaving   = saving === p.id;

                                                return (
                                                    <tr key={p.id} onClick={() => { if (!isEditing) navigate(`/processos/mudar-etapa/${p.id}`); }}>
                                                        <td>
                                                            <span className="bd-cliente">
                                                                <i style={{ background: color }} />
                                                                {p.client?.name || '—'}
                                                            </span>
                                                        </td>
                                                        <td className="bd-sec">{p.property?.description || '—'}</td>
                                                        <td>
                                                            <span className="bd-etapa">
                                                                {p.stepCurrent?.step?.description || p.stepCurrent?.description || '—'}
                                                            </span>
                                                        </td>
                                                        <td
                                                            style={{ minWidth: 170 }}
                                                            onClick={e => {
                                                                e.stopPropagation();
                                                                if (!isSaving) setEditingId(isEditing ? null : p.id);
                                                            }}
                                                        >
                                                            {isEditing ? (
                                                                <Select
                                                                    size="small"
                                                                    defaultValue={p.userId}
                                                                    style={{ width: '100%' }}
                                                                    loading={isSaving}
                                                                    autoFocus
                                                                    showSearch
                                                                    optionFilterProp="label"
                                                                    onSelect={(val: number) => handleResponsibleChange(p.id, val)}
                                                                    onBlur={() => setEditingId(null)}
                                                                    onClick={e => e.stopPropagation()}
                                                                    options={users.map(u => ({
                                                                        value: u.id,
                                                                        label: u.name || u.username,
                                                                    }))}
                                                                />
                                                            ) : (
                                                                <span className="bd-editavel" title="Trocar responsável">
                                                                    <Pessoa nome={p.nameUser} />
                                                                    <EditOutlined className="bd-lapis" />
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td><Pilula cor={dlColor}>{deadline} dias</Pilula></td>
                                                        <td className="bd-sec">{daysOpen}d</td>
                                                        <td><Pilula cor={statusInfo.bg}>{statusInfo.label}</Pilula></td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </section>
                        );
                    })}

                    {Object.keys(groups).length === 0 && !loading && vazio}
                    {legenda}
                </div>
            )}

            {aba === 'kanban' && (
                <div key="kanban" className="bd-troca">
                    <div className="bd-kanban">
                        {Object.entries(kanbanColumns).map(([etapa, items], ci) => {
                            const color = GROUP_COLORS[ci % GROUP_COLORS.length];
                            return (
                                <div key={etapa} className="bd-coluna">
                                    <div className="bd-coluna-topo">
                                        <i style={{ background: color }} />
                                        <span>{etapa}</span>
                                        <em>{items.length}</em>
                                    </div>
                                    <div className="bd-coluna-lista">
                                        {items.map(p => {
                                            const deadline   = p.stepCurrent?.deadline ?? 0;
                                            const daysOpen   = moment().diff(moment(p.createdAt), 'days');
                                            const dlColor    = getDeadlineColor(p.createdAt, deadline, p.status);
                                            const statusInfo = STATUS_MAP[p.status] ?? { bg: '#8E8E93', label: p.status };

                                            return (
                                                <div
                                                    key={p.id}
                                                    className="bd-ficha"
                                                    role="button"
                                                    tabIndex={0}
                                                    onClick={() => navigate(`/processos/mudar-etapa/${p.id}`)}
                                                    onKeyDown={e => { if (e.key === 'Enter') navigate(`/processos/mudar-etapa/${p.id}`); }}
                                                >
                                                    <div className="bd-ficha-nome">{p.client?.name || '—'}</div>
                                                    <div className="bd-ficha-linha"><BankOutlined />{p.stepCurrent?.flow || '—'}</div>
                                                    <div className="bd-ficha-linha"><HomeOutlined />{p.property?.description || '—'}</div>
                                                    <div className="bd-ficha-rodape">
                                                        <Pessoa nome={p.nameUser} />
                                                        <span style={{ display: 'flex', gap: 6 }}>
                                                            <Pilula cor={dlColor}>{daysOpen}d / {deadline}d</Pilula>
                                                        </span>
                                                    </div>
                                                    {p.status !== 'ACTIVE' ? (
                                                        <div style={{ marginTop: 8 }}><Pilula cor={statusInfo.bg}>{statusInfo.label}</Pilula></div>
                                                    ) : null}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {Object.keys(kanbanColumns).length === 0 && !loading && vazio}
                    {legenda}
                </div>
            )}
        </Spin>
    );
};

// ---------- pecas visuais ----------

const escurecer = (hex: string, f = 0.78) => {
    const h = hex.replace('#', '');
    if (h.length !== 6) return hex;
    const n = parseInt(h, 16);
    const r = Math.round(((n >> 16) & 255) * f);
    const g = Math.round(((n >> 8) & 255) * f);
    const b = Math.round((n & 255) * f);
    return `rgb(${r}, ${g}, ${b})`;
};

const Pilula: React.FC<{ cor: string }> = ({ cor, children }) => (
    <span className="bd-pilula" style={{ background: `${cor}1F`, color: escurecer(cor) }}>
        <i style={{ background: cor }} />
        {children}
    </span>
);

const CORES_PESSOA = ['#007AFF', '#AF52DE', '#FF9500', '#34C759', '#FF2D55', '#5AC8FA', '#5856D6', '#30B0C7'];

const Pessoa: React.FC<{ nome?: string }> = ({ nome }) => {
    if (!nome) return <span className="bd-sec">—</span>;
    const soma = Array.from(nome).reduce((a, c) => a + c.charCodeAt(0), 0);
    const cor = CORES_PESSOA[soma % CORES_PESSOA.length];
    const ini = nome.trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();
    return (
        <span className="bd-pessoa">
            <span className="bd-pessoa-avatar" style={{ background: cor }}>{ini}</span>
            <span className="bd-pessoa-nome">{nome}</span>
        </span>
    );
};

const CSS_BOARD = `
.bd-topo { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 22px; }
.bd-seg {
    position: relative; display: inline-grid; grid-auto-flow: column; grid-auto-columns: 1fr;
    padding: 2px; border-radius: 9px; background: rgba(120, 120, 128, .12);
}
.bd-seg::before {
    content: ""; position: absolute; top: 2px; bottom: 2px; left: 2px;
    width: calc((100% - 4px) / var(--n)); border-radius: 7px; background: #fff;
    box-shadow: 0 1px 3px rgba(0, 0, 0, .14), 0 0 0 .5px rgba(0, 0, 0, .05);
    transform: translateX(calc(var(--i) * 100%));
    transition: transform .32s cubic-bezier(.2, .8, .2, 1);
}
.bd-seg button {
    position: relative; z-index: 1; border: 0; background: transparent; height: 28px; padding: 0 18px; border-radius: 7px;
    font-size: 13px; font-weight: 500; color: #1D1D1F; cursor: pointer; transition: opacity .15s ease;
}
.bd-seg button:not(.on):hover { opacity: .65; }
.bd-seg button.on { text-shadow: 0 0 .3px currentColor; }
.bd-troca { animation: bd-troca .35s cubic-bezier(.2, .8, .2, 1) backwards; }
@keyframes bd-troca { from { opacity: 0; transform: translateY(6px); } }
.bd-coluna-lista .bd-ficha { animation: bd-troca .4s cubic-bezier(.2, .8, .2, 1) backwards; }
.bd-coluna-lista .bd-ficha:nth-child(2) { animation-delay: .04s; }
.bd-coluna-lista .bd-ficha:nth-child(3) { animation-delay: .08s; }
.bd-coluna-lista .bd-ficha:nth-child(4) { animation-delay: .12s; }
.bd-coluna-lista .bd-ficha:nth-child(n+5) { animation-delay: .16s; }
.bd-cartao-valor { transition: color .2s ease; }
.bd-cartao-icone { transition: transform .3s cubic-bezier(.34, 1.36, .64, 1); }
.bd-cartao:hover .bd-cartao-icone { transform: scale(1.1) rotate(-6deg); }
@media (prefers-reduced-motion: reduce) {
    .bd-seg::before, .bd-cartao-icone { transition: none; }
    .bd-troca, .bd-coluna-lista .bd-ficha { animation: none; }
}

.bd-cartoes { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin-bottom: 28px; }
.bd-cartao {
    position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 2px;
    padding: 16px 18px 15px; border: 0; border-radius: 14px; background: #fff; text-align: left; cursor: pointer;
    box-shadow: 0 0 0 .5px rgba(0, 0, 0, .08), 0 1px 2px rgba(0, 0, 0, .04), 0 6px 18px -8px rgba(0, 0, 0, .10);
    transition: transform .15s ease, box-shadow .2s ease;
}
.bd-cartao:hover { transform: translateY(-2px); box-shadow: 0 0 0 .5px rgba(0, 0, 0, .08), 0 14px 30px -12px rgba(0, 0, 0, .18); }
.bd-cartao:active { transform: scale(.98); }
.bd-cartao.on { box-shadow: 0 0 0 2px var(--c), 0 10px 26px -12px var(--c); }
.bd-cartao-icone {
    width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center;
    background: var(--c); color: #fff; font-size: 15px; margin-bottom: 10px;
}
.bd-cartao-valor { font-size: 30px; font-weight: 700; letter-spacing: -.03em; line-height: 1.05; color: #1D1D1F; font-variant-numeric: tabular-nums; }
.bd-cartao-rotulo { font-size: 13px; color: #6E6E73; font-weight: 500; }

.bd-secao { display: flex; align-items: center; justify-content: space-between; margin: 0 2px 10px; font-size: 17px; font-weight: 600; letter-spacing: -.015em; color: #1D1D1F; }
.bd-limpar { border: 0; background: transparent; color: #007AFF; font-size: 13px; font-weight: 500; cursor: pointer; }
.bd-mono { font-family: "SF Mono", ui-monospace, Menlo, monospace; font-size: 12px; color: #6E6E73; }
.bd-sec { color: #6E6E73; }
.bd-etapa { display: inline-block; padding: 2px 9px; border-radius: 7px; background: rgba(120, 120, 128, .12); color: #1D1D1F; font-size: 12.5px; font-weight: 500; white-space: nowrap; }

.bd-pilula { display: inline-flex; align-items: center; gap: 6px; padding: 2px 10px 2px 8px; border-radius: 999px; font-size: 12px; font-weight: 600; white-space: nowrap; }
.bd-pilula i { width: 7px; height: 7px; border-radius: 50%; display: block; }

.bd-pessoa { display: inline-flex; align-items: center; gap: 8px; min-width: 0; }
.bd-pessoa-avatar { width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; color: #fff; font-size: 10px; font-weight: 700; flex-shrink: 0; }
.bd-pessoa-nome { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bd-editavel { display: inline-flex; align-items: center; gap: 6px; padding: 2px 6px 2px 2px; margin-left: -2px; border-radius: 8px; cursor: pointer; transition: background-color .12s ease; }
.bd-editavel:hover { background: rgba(0, 122, 255, .08); }
.bd-lapis { font-size: 11px; color: #AEAEB2; opacity: 0; transition: opacity .12s ease; }
.bd-editavel:hover .bd-lapis { opacity: 1; color: #007AFF; }

.bd-grupo { margin-bottom: 30px; }
.bd-grupo-topo, .bd-coluna-topo { display: flex; align-items: center; gap: 9px; margin: 0 2px 10px; font-size: 15px; font-weight: 600; letter-spacing: -.01em; color: #1D1D1F; }
.bd-grupo-topo i, .bd-coluna-topo i { width: 10px; height: 10px; border-radius: 50%; display: block; flex-shrink: 0; }
.bd-grupo-topo em, .bd-coluna-topo em { font-style: normal; font-size: 12px; font-weight: 600; color: #6E6E73; background: rgba(120, 120, 128, .12); padding: 1px 8px; border-radius: 999px; }
.bd-tabela-caixa { overflow-x: auto; border-radius: 12px; background: #fff; box-shadow: 0 0 0 .5px rgba(0, 0, 0, .1); }
.bd-tabela { width: 100%; border-collapse: collapse; font-size: 13.5px; }
.bd-tabela th { padding: 10px 14px; text-align: left; font-size: 12px; font-weight: 600; color: #6E6E73; background: #FAFAFC; border-bottom: .5px solid rgba(60, 60, 67, .12); white-space: nowrap; }
.bd-tabela td { padding: 11px 14px; color: #1D1D1F; vertical-align: middle; border-bottom: .5px solid rgba(60, 60, 67, .12); }
.bd-tabela tbody tr { cursor: pointer; transition: background-color .1s ease; }
.bd-tabela tbody tr:last-child td { border-bottom: 0; }
.bd-tabela tbody tr:hover { background: #F2F7FF; }
.bd-cliente { display: inline-flex; align-items: center; gap: 9px; font-weight: 600; }
.bd-cliente i { width: 4px; height: 18px; border-radius: 2px; display: block; }

.bd-kanban { display: flex; gap: 14px; overflow-x: auto; padding: 2px 2px 14px; align-items: flex-start; }
.bd-coluna { flex: 0 0 286px; width: 286px; padding: 12px 10px 10px; border-radius: 16px; background: #F5F5F7; box-shadow: inset 0 0 0 .5px rgba(0, 0, 0, .05); }
.bd-coluna-topo { margin: 0 4px 10px; font-size: 13.5px; }
.bd-coluna-topo span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bd-coluna-lista { display: flex; flex-direction: column; gap: 8px; }
.bd-ficha {
    padding: 12px 13px; border-radius: 12px; background: #fff; cursor: pointer; outline: none;
    box-shadow: 0 0 0 .5px rgba(0, 0, 0, .08), 0 1px 2px rgba(0, 0, 0, .05);
    transition: transform .15s ease, box-shadow .2s ease;
}
.bd-ficha:hover { transform: translateY(-2px); box-shadow: 0 0 0 .5px rgba(0, 0, 0, .08), 0 12px 24px -12px rgba(0, 0, 0, .25); }
.bd-ficha:focus-visible { box-shadow: 0 0 0 3px rgba(0, 122, 255, .35); }
.bd-ficha-nome { font-weight: 600; font-size: 14px; color: #1D1D1F; margin-bottom: 6px; letter-spacing: -.01em; }
.bd-ficha-linha { display: flex; align-items: center; gap: 7px; font-size: 12.5px; color: #6E6E73; margin-bottom: 3px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.bd-ficha-linha .anticon { color: #AEAEB2; font-size: 12px; }
.bd-ficha-rodape { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 10px; font-size: 12.5px; }

.bd-legenda { display: flex; gap: 18px; flex-wrap: wrap; margin-top: 10px; font-size: 12px; color: #6E6E73; }
.bd-legenda span { display: inline-flex; align-items: center; gap: 6px; }
.bd-legenda i { width: 8px; height: 8px; border-radius: 50%; display: block; }
.bd-vazio { text-align: center; padding: 60px 20px; color: #AEAEB2; font-size: 14px; }
.bd-vazio .anticon { font-size: 34px; margin-bottom: 8px; }

@media (max-width: 900px) { .bd-cartoes { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
`;

export default Board;
