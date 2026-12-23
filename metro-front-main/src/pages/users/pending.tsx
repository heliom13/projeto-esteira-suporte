import {useCallback, useEffect, useState} from 'react'
import {Button, Card, message, Popconfirm, Select, Space, Table} from 'antd'
import api from '../../services/api'
import {AuthService} from '../../services/auth'
import {bankTypeLabel} from '../../utils/bankTypes'

type PendingUser = {
    id: string
    name: string
    email: string
    bankType?: string | null
}

const roleOptions = [
    {value: 'SECRETARY', label: 'Comum'},
    {value: 'ANALYST', label: 'Analista'},
    {value: 'PROCESSOR', label: 'Processo'},
]

// Contas criadas pela propria pessoa em /criar-conta. Some quando nao ha ninguem aguardando.
const PendingUsers = ({onApproved}: {onApproved: () => void}) => {
    const [pending, setPending] = useState<PendingUser[]>([])
    const [roles, setRoles] = useState<Record<string, string>>({})
    const [saving, setSaving] = useState(false)

    const load = useCallback(() => {
        AuthService.findPending()
            .then((response) => setPending(response.data))
            .catch(() => message.error('Erro ao buscar os cadastros aguardando aprovação'))
    }, [])

    useEffect(load, [load])

    const run = (action: Promise<unknown>, success: string, after?: () => void) => {
        setSaving(true)
        action
            .then(() => {
                message.success(success)
                after?.()
            })
            .catch((error) => message.error(error.response?.data?.message || 'Não foi possível concluir. Tente novamente.'))
            .finally(() => {
                setSaving(false)
                load()
            })
    }

    if (!pending.length) return null

    const columns = [
        {title: 'Nome', dataIndex: 'name'},
        {title: 'Email', dataIndex: 'email'},
        {title: 'Banco que opera', dataIndex: 'bankType', render: bankTypeLabel},
        {
            title: 'Tipo',
            key: 'role',
            render: (user: PendingUser) => (
                <Select
                    style={{width: 130}}
                    placeholder="Escolha"
                    options={roleOptions}
                    value={roles[user.id]}
                    onChange={(role) => setRoles((current) => ({...current, [user.id]: role}))}
                />
            ),
        },
        {
            title: 'Ações',
            key: 'acoes',
            render: (user: PendingUser) => (
                <Space>
                    <Button
                        type="primary"
                        disabled={!roles[user.id] || saving}
                        onClick={() => run(AuthService.approve(user.id, roles[user.id]), `${user.name} já pode entrar`, onApproved)}
                    >
                        Aprovar
                    </Button>
                    <Popconfirm
                        title={`Recusar o cadastro de "${user.name}"? Ele será apagado.`}
                        okText="Sim, recusar"
                        cancelText="Cancelar"
                        okButtonProps={{danger: true}}
                        onConfirm={() => run(api.delete(`/users/${user.id}`), 'Cadastro recusado')}
                    >
                        <Button danger disabled={saving}>Recusar</Button>
                    </Popconfirm>
                </Space>
            ),
        },
    ]

    return (
        <Card title={`Aguardando aprovação (${pending.length})`} style={{marginBottom: 24}}>
            <Table rowKey="id" dataSource={pending} columns={columns} pagination={false} scroll={{x: true}}/>
        </Card>
    )
}

export default PendingUsers
