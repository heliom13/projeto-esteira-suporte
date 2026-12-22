import {Badge, Button, Dropdown} from 'antd';
import React, {useEffect, useState} from 'react';
import {Outlet, useNavigate} from 'react-router-dom';
import {BankOutlined, BellOutlined} from '@ant-design/icons';
import api from "../../services/api";
import {TaskBell} from '../../components/taskBell';
import {AssistenteFlutuante} from '../../components/assistente/AssistenteFlutuante';
import {AppShell} from '../../components/shell/AppShell';
import {SECOES_FINANCIAMENTO} from '../../components/menu';
import ProcessSearch from '../../components/processSearch/ProcessSearch';
import {useAuth} from '../../contexts/AuthContext';

export default function MainLayout({children}: any) {
    const [unreadCount, setUnreadCount] = useState(0);
    const [notifications, setNotifications] = useState<any[]>([]);
    const navigate = useNavigate();
    const {hasAnyRole} = useAuth();

    const fetchNotifications = () => {
        api.get('/notifications')
            .then(response => {
                const unreadNotifications = response.data.filter((notification: any) => !notification.read);
                setUnreadCount(unreadNotifications.length);
                setNotifications(response.data);
            })
            .catch(error => {
                console.error('Error fetching notifications', error);
            });
    };

    useEffect(() => {
        fetchNotifications();
        // atualiza a cada 5 minutos
        const intervalId = setInterval(fetchNotifications, 5 * 60 * 1000);
        return () => clearInterval(intervalId);
    }, []);

    const handleNotificationClick = (notification: any) => {
        api.put(`/notifications/${notification.id}/read`)
            .then(() => {
                fetchNotifications();
                navigate(`/processos/mudar-etapa/${notification.processId}`);
            })
            .catch(error => {
                console.error('Error marking notification as read', error);
            });
    };

    const listaNotificacoes = (
        <div className="ap-notificacoes">
            <div className="ap-notificacoes-titulo">Notificações</div>
            {notifications.length === 0 ? (
                <div className="ap-vazio">Nenhuma notificação</div>
            ) : (
                notifications.map((notification: any) => (
                    <button
                        type="button"
                        key={notification.id}
                        className={`ap-notificacao${notification.read ? '' : ' nao-lida'}`}
                        onClick={() => handleNotificationClick(notification)}
                    >
                        <strong>{notification.description}</strong>
                        <div>Etapa: {notification.currentStepName}</div>
                        <div className={notification.deadlineStatus === 'Atrasado' ? 'atrasado' : ''}>
                            Prazo: {notification.deadlineStatus}
                        </div>
                        <div>{new Date(notification.createdAt).toLocaleString('pt-BR')}</div>
                    </button>
                ))
            )}
        </div>
    );

    return (
        <>
            <AppShell
                area="Financiamento"
                home="/esteira"
                cor="#007AFF"
                corClara="#5AC8FA"
                sombra="rgba(0, 122, 255, 0.45)"
                iconeMarca={<BankOutlined/>}
                secoes={SECOES_FINANCIAMENTO}
                busca={hasAnyRole(["ADMIN", "ANALYST", "PROCESSOR"]) ? <ProcessSearch/> : null}
                acoes={
                    <>
                        <Dropdown overlay={listaNotificacoes} placement="bottomRight" trigger={['click']}>
                            <Badge count={unreadCount} size="small" offset={[-4, 4]}>
                                <Button icon={<BellOutlined/>} aria-label="Notificações"/>
                            </Badge>
                        </Dropdown>
                        <TaskBell/>
                    </>
                }
            >
                {children}
                <Outlet/>
            </AppShell>
            <AssistenteFlutuante/>
        </>
    );
}
