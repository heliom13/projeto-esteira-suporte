import {useEffect, useState} from 'react'
import {Button, Form, Input, Typography} from 'antd'
import {LockOutlined, MailOutlined} from '@ant-design/icons'
import {SuporteCasa} from '../../components/brand/SuporteLogo'
import {Link, useNavigate} from 'react-router-dom'
import onNotification from '../../components/notification/notification'
import {useAuth} from '../../contexts/AuthContext'
import {apiLogin} from '../../services/api'

const {Text} = Typography

const LoginForm = ({redirectTo}: {redirectTo: string}) => {
    const navigate = useNavigate()
    const {authenticate} = useAuth()
    const [entrando, setEntrando] = useState(false)
    const [demorando, setDemorando] = useState(false)

    // Depois de alguns segundos esperando, avisa que o servidor esta respondendo
    // devagar, para a pessoa nao achar que travou e clicar de novo.
    useEffect(() => {
        if (!entrando) {
            setDemorando(false)
            return
        }
        const timer = setTimeout(() => setDemorando(true), 4000)
        return () => clearTimeout(timer)
    }, [entrando])

    const onFinish = (values: any) => {
        setEntrando(true)
        apiLogin
            .post('/login', {
                email: values.mail,
                password: values.password,
            })
            .then((response) => {
                localStorage.setItem('token', response.data.token)
                onNotification('success', {message: 'Sucesso'})
                authenticate(response.data.token)
                navigate(redirectTo)
            })
            .catch((error) => {
                setEntrando(false)
                const status = error?.response?.status
                if (!status) {
                    onNotification('error', {
                        message: 'Servidor sem resposta',
                        description: 'Não foi possível falar com o servidor. Verifique sua internet e tente novamente.',
                    })
                } else if (status === 403 && error.response.data?.code === 'PENDING_APPROVAL') {
                    onNotification('warning', {
                        message: 'Conta aguardando aprovação',
                        description: 'Seu cadastro foi recebido. Você poderá entrar assim que um administrador aprovar.',
                    })
                } else if (status >= 500) {
                    onNotification('error', {
                        message: 'Erro no servidor',
                        description: 'O servidor teve um problema ao entrar. Tente novamente em instantes.',
                    })
                } else {
                    onNotification('error', {
                        message: 'Erro',
                        description: 'E-mail ou senha incorretos. Tente novamente.',
                    })
                }
            })
    }

    return (
        <Form onFinish={onFinish} autoComplete="off" layout="vertical" requiredMark={false}>
            <Form.Item
                label="E-mail"
                name="mail"
                rules={[{required: true}, {type: 'email'}]}
            >
                <Input prefix={<MailOutlined style={{color: '#AEAEB2'}}/>} placeholder="nome@empresa.com" autoComplete="username"/>
            </Form.Item>
            <Form.Item
                label="Senha"
                name="password"
                rules={[{required: true, message: 'Por favor, digite a senha!'}]}
            >
                <Input.Password prefix={<LockOutlined style={{color: '#AEAEB2'}}/>} placeholder="Senha" autoComplete="current-password"/>
            </Form.Item>
            <Form.Item>
                <Button type="primary" htmlType="submit" block loading={entrando}>
                    {entrando ? 'Entrando...' : 'Entrar'}
                </Button>
                {demorando ? (
                    <Text type="secondary" style={{display: 'block', marginTop: 8, fontSize: 12, textAlign: 'center'}}>
                        Conectando ao servidor, isso pode levar alguns segundos...
                    </Text>
                ) : null}
            </Form.Item>
            <Link to="/redefinir-senha" className="lg-esqueci">
                Esqueci a senha
            </Link>
            <Link to="/criar-conta" className="lg-esqueci" style={{marginTop: 10}}>
                Não tem conta? <b>Criar conta</b>
            </Link>
        </Form>
    )
}

export const CSS_LOGIN = `
.lg-pagina {
    min-height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 40px 16px;
    background:
        radial-gradient(900px 600px at 15% 10%, rgba(90, 200, 250, .22), transparent 60%),
        radial-gradient(800px 600px at 90% 95%, rgba(0, 122, 255, .16), transparent 60%),
        #F5F5F7;
}
.lg-cartao {
    width: 100%;
    max-width: 400px;
    padding: 36px 36px 28px;
    border-radius: 22px;
    background: rgba(255, 255, 255, .82);
    backdrop-filter: saturate(180%) blur(24px);
    -webkit-backdrop-filter: saturate(180%) blur(24px);
    box-shadow: 0 30px 70px -24px rgba(0, 0, 0, .22), 0 0 0 .5px rgba(0, 0, 0, .08);
    animation: lg-entra .6s cubic-bezier(.2, .8, .2, 1) backwards;
}
.lg-icone {
    width: 64px;
    height: 64px;
    margin: 0 auto 16px;
    border-radius: 16px;
    display: grid;
    place-items: center;
    color: #fff;
    font-size: 30px;
    background: linear-gradient(160deg, #5AC8FA, #007AFF);
    box-shadow: 0 10px 24px -8px rgba(0, 122, 255, .6), inset 0 .5px 0 rgba(255, 255, 255, .45);
}
.lg-titulo { text-align: center; font-size: 24px; font-weight: 700; letter-spacing: -.025em; color: #1D1D1F; }
.lg-sub { text-align: center; color: #6E6E73; font-size: 14px; margin: 4px 0 22px; }
.lg-seg {
    position: relative;
    display: flex;
    padding: 2px;
    margin-bottom: 20px;
    border-radius: 9px;
    background: rgba(120, 120, 128, .12);
}
.lg-seg button {
    flex: 1;
    height: 30px;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: #1D1D1F;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition: background-color .15s ease, box-shadow .15s ease;
}
.lg-seg::before {
    content: "";
    position: absolute;
    top: 2px;
    bottom: 2px;
    left: 2px;
    width: calc(50% - 2px);
    border-radius: 7px;
    background: #fff;
    box-shadow: 0 1px 3px rgba(0, 0, 0, .14), 0 0 0 .5px rgba(0, 0, 0, .05);
    transition: transform .32s cubic-bezier(.2, .8, .2, 1);
}
.lg-seg.admin::before { transform: translateX(100%); }
.lg-seg button { position: relative; z-index: 1; }
.lg-seg button.on { text-shadow: 0 0 .3px currentColor; }
.lg-troca { animation: lg-troca .3s ease backwards; }
@keyframes lg-troca { from { opacity: 0; transform: translateY(4px); } }
.lg-aviso {
    margin-bottom: 16px;
    padding: 10px 12px;
    border-radius: 10px;
    background: rgba(255, 149, 0, .12);
    color: #9A5200;
    font-size: 13px;
}
.lg-cartao .ant-input-affix-wrapper, .lg-cartao .ant-input { height: 42px; }
.lg-cartao .ant-input-affix-wrapper .ant-input { height: auto; }
.lg-cartao .ant-btn-primary { height: 42px; font-size: 15px; border-radius: 11px; }
.lg-esqueci { display: block; text-align: center; font-size: 13px; }
.lg-rodape { text-align: center; color: #AEAEB2; font-size: 12px; margin-top: 18px; }
@keyframes lg-entra { from { opacity: 0; transform: translateY(12px) scale(.98); } }
@media (prefers-reduced-motion: reduce) { .lg-cartao, .lg-troca { animation: none; } .lg-seg::before { transition: none; } }
`

const Login = () => {
    const [modo, setModo] = useState<'usuario' | 'administrador'>('usuario')

    // Acorda o servidor e o banco assim que a tela de login abre, enquanto a
    // pessoa ainda digita: quando ela clicar em "Entrar" a conexao ja esta pronta.
    // O resultado e ignorado (requisicao "no-cors": so precisa chegar ao servidor);
    // se falhar, o login segue normalmente.
    useEffect(() => {
        fetch(`${apiLogin.defaults.baseURL}actuator/health/db`, {mode: 'no-cors', cache: 'no-store'})
            .catch(() => undefined)
    }, [])

    return (
        <div className="lg-pagina">
            <style>{CSS_LOGIN}</style>
            <div className="lg-cartao">
                <div className="lg-icone"><SuporteCasa/></div>
                <div className="lg-titulo">Entrar na Esteira</div>
                <div className="lg-sub">Suporte Imobiliário</div>
                <div className={`lg-seg${modo === 'administrador' ? ' admin' : ''}`} role="tablist">
                    <button type="button" role="tab" aria-selected={modo === 'usuario'}
                            className={modo === 'usuario' ? 'on' : ''} onClick={() => setModo('usuario')}>
                        Usuário
                    </button>
                    <button type="button" role="tab" aria-selected={modo === 'administrador'}
                            className={modo === 'administrador' ? 'on' : ''} onClick={() => setModo('administrador')}>
                        Administrador
                    </button>
                </div>
                {modo === 'administrador' ? (
                    <div className="lg-aviso lg-troca">
                        Acesso restrito. Somente administradores podem aprovar e gerenciar contas de usuários.
                    </div>
                ) : null}
                <LoginForm key={modo} redirectTo={modo === 'usuario' ? '/' : '/usuarios'}/>
            </div>
        </div>
    )
}

export default Login
