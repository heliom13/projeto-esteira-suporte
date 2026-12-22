import React from 'react';
import {
    CheckSquareOutlined,
    HistoryOutlined,
    HomeOutlined,
    PartitionOutlined,
    ProfileOutlined,
    UserOutlined,
} from '@ant-design/icons';
import {SecaoMenu} from '../shell/AppShell';

// Menu lateral da area Regularizacao.
export const SECOES_REGULARIZACAO: SecaoMenu[] = [
    {
        itens: [
            {key: "inicio", label: "Início", path: "/regularizacao", icon: <HomeOutlined/>},
            {key: "tarefas", label: "Tarefas", path: "/regularizacao/tarefas", icon: <CheckSquareOutlined/>},
        ],
    },
    {
        titulo: "Trabalho",
        itens: [
            {key: "processos", label: "Processos", path: "/regularizacao/processos", icon: <ProfileOutlined/>},
            {key: "clientes", label: "Clientes", path: "/regularizacao/clientes", icon: <UserOutlined/>},
        ],
    },
    {
        titulo: "Configuração",
        itens: [
            {key: "fluxos", label: "Fluxos", path: "/regularizacao/fluxos", icon: <PartitionOutlined/>},
            {key: "historico", label: "Histórico", path: "/regularizacao/historico", icon: <HistoryOutlined/>},
        ],
    },
];
