import React from 'react';
import {Outlet} from 'react-router-dom';
import {FileProtectOutlined} from '@ant-design/icons';
import {TaskBell} from '../../components/taskBell';
import {AssistenteFlutuante} from '../../components/assistente/AssistenteFlutuante';
import {AppShell} from '../../components/shell/AppShell';
import {SECOES_REGULARIZACAO} from '../../components/menu/regularizacaoMenu';

export default function RegularizacaoLayout() {
    return (
        <>
            <AppShell
                area="Regularização"
                home="/regularizacao"
                cor="#28A745"
                corClara="#5BD679"
                sombra="rgba(40, 167, 69, 0.45)"
                iconeMarca={<FileProtectOutlined/>}
                secoes={SECOES_REGULARIZACAO}
                acoes={<TaskBell/>}
            >
                <Outlet/>
            </AppShell>
            <AssistenteFlutuante/>
        </>
    );
}
