import React, {CSSProperties, ReactNode, useEffect, useMemo, useRef, useState} from 'react';
import {Drawer, Menu, Tooltip} from 'antd';
import {Link, useLocation, useNavigate} from 'react-router-dom';
import {LogoutOutlined, MenuOutlined, SwapOutlined} from '@ant-design/icons';
import {useAuth} from '../../contexts/AuthContext';
import {useWorkspace} from '../../contexts/WorkspaceContext';

/**
 * Estrutura das telas no estilo macOS: barra lateral translucida com secoes,
 * barra de ferramentas com material "vidro" e area de conteudo branca.
 * Os estilos estao em App.less (classes ap-*).
 */

export type ItemMenu = {
    key: string;
    label: string;
    icon?: ReactNode;
    path?: string;
    roles?: string[];
    children?: ItemMenu[];
};

export type SecaoMenu = {
    titulo?: string;
    itens: ItemMenu[];
};

type Props = {
    area: string;
    home: string;
    cor: string;
    corClara: string;
    sombra: string;
    iconeMarca: ReactNode;
    secoes: SecaoMenu[];
    busca?: ReactNode;
    acoes?: ReactNode;
    children: ReactNode;
};

const PAPEIS: Record<string, string> = {
    ADMIN: 'Administrador',
    ANALYST: 'Analista',
    PROCESSOR: 'Processador',
    SECRETARY: 'Secretaria',
};

const iniciais = (nome?: string) =>
    (nome || '?')
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0])
        .join('')
        .toUpperCase();

// o item cujo caminho e o prefixo mais longo do endereco atual fica selecionado
const acharAtual = (secoes: SecaoMenu[], pathname: string) => {
    let melhor: ItemMenu | null = null;
    const ver = (item: ItemMenu) => {
        if (item.path) {
            const p = item.path.replace(/\/$/, '');
            const casa = pathname === p || pathname.startsWith(p + '/') || (p === '' && pathname === '/');
            if (casa && (!melhor || (melhor.path || '').length < p.length)) melhor = item;
        }
        item.children?.forEach(ver);
    };
    secoes.forEach((s) => s.itens.forEach(ver));
    return melhor as ItemMenu | null;
};

export const AppShell = ({area, home, cor, corClara, sombra, iconeMarca, secoes, busca, acoes, children}: Props) => {
    const {user, hasAnyRole, logout} = useAuth();
    const {setWorkspace} = useWorkspace();
    const navigate = useNavigate();
    const {pathname} = useLocation();
    const [menuCelular, setMenuCelular] = useState(false);

    const conteudo = useRef<HTMLDivElement>(null);
    const pagina = useRef<HTMLDivElement>(null);

    // Ao trocar de tela: fecha o menu do celular, volta ao topo e repete a
    // animacao de entrada (sem remontar a pagina, para nao refazer consultas).
    useEffect(() => {
        setMenuCelular(false);
        conteudo.current?.scrollTo({top: 0});
        const el = pagina.current;
        if (el) {
            el.classList.remove('ap-entrada');
            void el.offsetWidth;
            el.classList.add('ap-entrada');
        }
    }, [pathname]);

    const permitido = (item: ItemMenu) => !item.roles || hasAnyRole(item.roles);
    const visiveis = useMemo(
        () =>
            secoes
                .map((s) => ({
                    ...s,
                    itens: s.itens
                        .filter(permitido)
                        .map((i) => (i.children ? {...i, children: i.children.filter(permitido)} : i))
                        .filter((i) => !i.children || i.children.length > 0),
                }))
                .filter((s) => s.itens.length > 0),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [secoes, user]
    );

    const atual = acharAtual(visiveis, pathname);
    const pai = visiveis.flatMap((s) => s.itens).find((i) => i.children?.some((c) => c.key === atual?.key));

    const trocarArea = () => {
        setWorkspace(null);
        navigate('/escolha');
    };

    const sair = () => {
        localStorage.removeItem('token');
        setWorkspace(null);
        logout();
        navigate('/login');
    };

    const vars = {'--ap-cor': cor, '--ap-cor-clara': corClara, '--ap-sombra': sombra} as CSSProperties;

    const renderItem = (item: ItemMenu) =>
        item.children ? (
            <Menu.SubMenu key={item.key} title={item.label} icon={item.icon}>
                {item.children.map(renderItem)}
            </Menu.SubMenu>
        ) : (
            <Menu.Item key={item.key} icon={item.icon}>
                {item.path ? <Link to={item.path}>{item.label}</Link> : item.label}
            </Menu.Item>
        );

    const lateral = (
        <>
            <Link to={home} className="ap-marca">
                <span className="ap-marca-icone">{iconeMarca}</span>
                <span>
                    <div className="ap-marca-nome">Esteira</div>
                    <div className="ap-marca-area">{area}</div>
                </span>
            </Link>
            {busca ? <div className="ap-busca">{busca}</div> : null}
            <nav className="ap-lateral-menu">
                <Menu
                    className="ap-menu"
                    mode="inline"
                    selectedKeys={atual ? [atual.key] : []}
                    defaultOpenKeys={pai ? [pai.key] : []}
                    inlineIndent={14}
                >
                    {visiveis.map((s, i) =>
                        s.titulo ? (
                            <Menu.ItemGroup key={`secao-${i}`} title={<span className="ap-secao">{s.titulo}</span>}>
                                {s.itens.map(renderItem)}
                            </Menu.ItemGroup>
                        ) : (
                            s.itens.map(renderItem)
                        )
                    )}
                </Menu>
            </nav>
            <div className="ap-usuario">
                <span className="ap-avatar" style={{background: `linear-gradient(160deg, ${corClara}, ${cor})`}}>
                    {iniciais(user?.name)}
                </span>
                <span className="ap-usuario-nome">
                    {user?.name || 'Usuário'}
                    <small>{PAPEIS[user?.role || ''] || user?.role || ''}</small>
                </span>
                <Tooltip title="Sair">
                    <button type="button" className="ap-botao-icone" onClick={sair} aria-label="Sair">
                        <LogoutOutlined/>
                    </button>
                </Tooltip>
            </div>
        </>
    );

    return (
        <div className="ap-app" style={vars}>
            <aside className="ap-lateral">{lateral}</aside>

            <Drawer
                placement="left"
                visible={menuCelular}
                onClose={() => setMenuCelular(false)}
                width={272}
                closable={false}
                bodyStyle={{padding: 0, display: 'flex', flexDirection: 'column', background: '#F2F2F5', ...vars}}
            >
                {lateral}
            </Drawer>

            <main className="ap-principal">
                <header className="ap-barra">
                    <button
                        type="button"
                        className="ap-botao-icone ap-mobile-menu"
                        onClick={() => setMenuCelular(true)}
                        aria-label="Abrir menu"
                    >
                        <MenuOutlined/>
                    </button>
                    <div className="ap-barra-titulo">
                        <span className="ap-ponto"/>
                        {atual ? (pai ? `${pai.label} · ${atual.label}` : atual.label) : area}
                    </div>
                    <div className="ap-barra-acoes">
                        <button type="button" className="ap-trocar" onClick={trocarArea}>
                            <SwapOutlined/> <span className="ap-trocar-texto">Trocar de área</span>
                        </button>
                        {acoes}
                    </div>
                </header>
                <div className="ap-conteudo" ref={conteudo}>
                    <div className="ap-pagina ap-entrada" ref={pagina}>{children}</div>
                </div>
            </main>
        </div>
    );
};

export default AppShell;
