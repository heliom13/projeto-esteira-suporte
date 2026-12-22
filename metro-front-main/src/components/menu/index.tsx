import React from 'react';
import {
    BankOutlined,
    CheckSquareOutlined,
    FileTextOutlined,
    FolderOutlined,
    HistoryOutlined,
    HomeOutlined,
    PartitionOutlined,
    ProfileOutlined,
    ShopOutlined,
    TeamOutlined,
    ThunderboltOutlined,
    UserOutlined,
} from '@ant-design/icons';
import {SecaoMenu} from '../shell/AppShell';

const TODOS = ["ADMIN", "ANALYST", "PROCESSOR", "SECRETARY"];

// Menu lateral da area Financiamento, agrupado em secoes como no macOS.
// Os papeis (roles) de cada item sao os mesmos de antes.
export const SECOES_FINANCIAMENTO: SecaoMenu[] = [
    {
        itens: [
            {key: "esteira", label: "Esteira de Processos", path: "/esteira", icon: <ThunderboltOutlined/>, roles: TODOS},
            {key: "tarefas", label: "Tarefas", path: "/tarefas", icon: <CheckSquareOutlined/>, roles: TODOS},
        ],
    },
    {
        titulo: "Trabalho",
        itens: [
            {key: "processos", label: "Processos", path: "/processos", icon: <ProfileOutlined/>, roles: ["ADMIN", "ANALYST", "PROCESSOR"]},
            {key: "propostas", label: "Propostas", path: "/propostas", icon: <FileTextOutlined/>, roles: ["ADMIN", "ANALYST"]},
        ],
    },
    {
        titulo: "Cadastros",
        itens: [
            {key: "clientes", label: "Clientes", path: "/cliente-comprador", icon: <UserOutlined/>, roles: ["ADMIN", "ANALYST", "SECRETARY"]},
            {key: "imoveis", label: "Imóveis", path: "/cliente-vendedor", icon: <HomeOutlined/>, roles: ["ADMIN", "ANALYST", "SECRETARY"]},
            {key: "imobiliaria", label: "Imobiliária/Corretor", path: "/imobiliaria", icon: <ShopOutlined/>, roles: ["ADMIN", "ANALYST", "SECRETARY"]},
        ],
    },
    {
        titulo: "Configuração",
        itens: [
            {
                key: "criar-fluxo",
                label: "Fluxos",
                icon: <PartitionOutlined/>,
                roles: ["ADMIN", "ANALYST"],
                children: [
                    {key: "criar-fluxo-privados", label: "Bancos Privados", path: "/criar-fluxo/bancos-privados", icon: <BankOutlined/>, roles: ["ADMIN", "ANALYST"]},
                    {key: "criar-fluxo-caixa", label: "Caixa", path: "/criar-fluxo/caixa", icon: <BankOutlined/>, roles: ["ADMIN", "ANALYST"]},
                ],
            },
            {key: "documentos", label: "Documentos", path: "/documentos", icon: <FolderOutlined/>, roles: ["ADMIN"]},
            {key: "usuarios", label: "Usuários", path: "/usuarios", icon: <TeamOutlined/>, roles: ["ADMIN"]},
            {key: "historico", label: "Histórico", path: "/historico", icon: <HistoryOutlined/>, roles: TODOS},
        ],
    },
];
