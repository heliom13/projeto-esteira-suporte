import React, {ReactNode} from "react";
import {Link} from "react-router-dom";
import {
    CheckSquareOutlined,
    FileTextOutlined,
    HomeOutlined,
    ProfileOutlined,
    RightOutlined,
    ThunderboltOutlined,
    UserOutlined,
} from "@ant-design/icons";
import {useAuth} from "../../contexts/AuthContext";

type Atalho = {
    titulo: string;
    texto: string;
    path: string;
    cor: string;
    icone: ReactNode;
    roles: string[];
};

const TODOS = ["ADMIN", "ANALYST", "PROCESSOR", "SECRETARY"];

const ATALHOS: Atalho[] = [
    {titulo: "Esteira de Processos", texto: "Acompanhe cada processo por etapa e prazo", path: "/esteira", cor: "#007AFF", icone: <ThunderboltOutlined/>, roles: TODOS},
    {titulo: "Tarefas", texto: "O que foi passado para você e para a equipe", path: "/tarefas", cor: "#FF9500", icone: <CheckSquareOutlined/>, roles: TODOS},
    {titulo: "Processos", texto: "Abrir, avançar e finalizar processos", path: "/processos", cor: "#AF52DE", icone: <ProfileOutlined/>, roles: ["ADMIN", "ANALYST", "PROCESSOR"]},
    {titulo: "Propostas", texto: "Propostas de financiamento", path: "/propostas", cor: "#5856D6", icone: <FileTextOutlined/>, roles: ["ADMIN", "ANALYST"]},
    {titulo: "Clientes", texto: "Cadastro de compradores", path: "/cliente-comprador", cor: "#34C759", icone: <UserOutlined/>, roles: ["ADMIN", "ANALYST", "SECRETARY"]},
    {titulo: "Imóveis", texto: "Cadastro de imóveis e vendedores", path: "/cliente-vendedor", cor: "#30B0C7", icone: <HomeOutlined/>, roles: ["ADMIN", "ANALYST", "SECRETARY"]},
];

const saudacao = () => {
    const h = new Date().getHours();
    if (h < 12) return "Bom dia";
    if (h < 18) return "Boa tarde";
    return "Boa noite";
};

const CSS_HOME = `
.hm-data { color: #6E6E73; font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: .03em; margin-bottom: 2px; }
.hm-grade { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 14px; margin-top: 8px; }
.hm-atalho {
    display: flex; align-items: center; gap: 14px; padding: 16px 16px; border-radius: 14px; background: #fff; color: #1D1D1F;
    box-shadow: 0 0 0 .5px rgba(0, 0, 0, .08), 0 1px 2px rgba(0, 0, 0, .04), 0 6px 18px -8px rgba(0, 0, 0, .10);
    transition: transform .15s ease, box-shadow .2s ease;
}
.hm-atalho:hover { color: #1D1D1F; transform: translateY(-2px); box-shadow: 0 0 0 .5px rgba(0, 0, 0, .08), 0 14px 30px -12px rgba(0, 0, 0, .2); }
.hm-atalho:active { transform: scale(.98); }
.hm-icone { width: 42px; height: 42px; border-radius: 11px; display: grid; place-items: center; color: #fff; font-size: 20px; flex-shrink: 0; }
.hm-titulo { font-weight: 600; font-size: 15px; letter-spacing: -.01em; }
.hm-texto { font-size: 12.5px; color: #6E6E73; margin-top: 1px; }
.hm-seta { margin-left: auto; color: #C7C7CC; font-size: 12px; }
`;

const Home = () => {
    const {user, hasAnyRole} = useAuth();
    const primeiroNome = (user?.name || "").trim().split(/\s+/)[0];
    const hoje = new Date().toLocaleDateString("pt-BR", {weekday: "long", day: "numeric", month: "long"});

    return (
        <>
            <style>{CSS_HOME}</style>
            <div className="hm-data">{hoje}</div>
            <h1 className="ap-titulo-grande">
                {saudacao()}{primeiroNome ? `, ${primeiroNome}` : ""}.
            </h1>
            <div className="ap-subtitulo">Por onde você quer começar?</div>
            <div className="hm-grade">
                {ATALHOS.filter((a) => hasAnyRole(a.roles)).map((a) => (
                    <Link key={a.path} to={a.path} className="hm-atalho">
                        <span className="hm-icone" style={{background: `linear-gradient(160deg, ${a.cor}CC, ${a.cor})`}}>
                            {a.icone}
                        </span>
                        <span>
                            <div className="hm-titulo">{a.titulo}</div>
                            <div className="hm-texto">{a.texto}</div>
                        </span>
                        <RightOutlined className="hm-seta"/>
                    </Link>
                ))}
            </div>
        </>
    );
};

export default Home;
