import React, {useCallback, useEffect, useState} from "react";
import {Badge, Button, Dropdown, List} from "antd";
import {CheckSquareOutlined} from "@ant-design/icons";
import {useNavigate} from "react-router-dom";
import moment from "moment";
import "moment/locale/pt-br";
import {TaskService} from "../../services/task";
import {useWorkspace} from "../../contexts/WorkspaceContext";


type TaskProps = {
    id: number;
    title: string;
    description: string | null;
    assignedByName: string;
    createdAt: string;
    seen: boolean;
};

type TaskBellProps = {
    color?: string;
};

export const TaskBell: React.FC<TaskBellProps> = () => {
    moment.locale("pt-br");
    const navigate = useNavigate();
    const {workspace} = useWorkspace();
    const [unseenTasks, setUnseenTasks] = useState<TaskProps[]>([]);
    const [open, setOpen] = useState(false);
    const tasksPath = workspace === "regularizacao" ? "/regularizacao/tarefas" : "/tarefas";

    const fetchMine = useCallback(() => {
        TaskService.getMine()
            .then((response) => {
                const unseen = (response.data as TaskProps[]).filter((task) => !task.seen);
                setUnseenTasks(unseen);
                if (unseen.length > 0) {
                    setOpen(true);
                }
            })
            .catch(() => {});
    }, []);

    useEffect(() => {
        fetchMine();
        const intervalId = setInterval(fetchMine, 5 * 60 * 1000);
        return () => clearInterval(intervalId);
    }, [fetchMine]);

    const dismiss = useCallback(() => {
        if (unseenTasks.length > 0) {
            TaskService.markAllSeen().then(() => setUnseenTasks([]));
        }
        setOpen(false);
    }, [unseenTasks]);

    const goToTasks = () => {
        dismiss();
        navigate(tasksPath);
    };

    const overlay = (
        <div className="ap-notificacoes">
            <div className="ap-notificacoes-titulo">Novas tarefas para você</div>
            <List
                dataSource={unseenTasks}
                split={false}
                renderItem={(task) => (
                    <button type="button" className="ap-notificacao nao-lida" onClick={goToTasks}>
                        <strong>{task.title}</strong>
                        <div>
                            Por {task.assignedByName} · {moment(task.createdAt).format("DD/MM [às] HH:mm")}
                        </div>
                    </button>
                )}
            />
            <div style={{padding: "6px 4px 2px"}}>
                <Button block onClick={dismiss}>
                    Marcar como visto
                </Button>
            </div>
        </div>
    );

    return (
        <Dropdown
            overlay={overlay}
            visible={open}
            onVisibleChange={(visible) => {
                if (!visible) dismiss();
            }}
            placement="bottomRight"
        >
            <Badge count={unseenTasks.length} size="small" offset={[-4, 4]}>
                <Button
                    icon={<CheckSquareOutlined/>}
                    onClick={goToTasks}
                    aria-label="Tarefas"
                />
            </Badge>
        </Dropdown>
    );
};
