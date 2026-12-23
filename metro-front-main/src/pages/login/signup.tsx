import {useState} from 'react'
import {Button, Form, Input, Select} from 'antd'
import {LockOutlined, MailOutlined, UserOutlined} from '@ant-design/icons'
import {Link} from 'react-router-dom'
import {SuporteCasa} from '../../components/brand/SuporteLogo'
import onNotification from '../../components/notification/notification'
import {AuthService} from '../../services/auth'
import {bankTypeOptions} from '../../utils/bankTypes'
import {CSS_LOGIN} from './index'

const icone = {style: {color: '#AEAEB2'}}

const Signup = () => {
    const [enviando, setEnviando] = useState(false)
    const [enviado, setEnviado] = useState(false)

    const onFinish = (values: any) => {
        setEnviando(true)
        AuthService.signup({
            name: values.name,
            email: values.mail,
            password: values.password,
            bankType: values.bankType ?? null,
        })
            .then(() => setEnviado(true))
            .catch((error) => {
                onNotification('error', {
                    message: 'Não foi possível criar a conta',
                    description: error?.response?.data?.message
                        || 'O servidor não respondeu. Verifique sua internet e tente novamente.',
                })
            })
            .finally(() => setEnviando(false))
    }

    return (
        <div className="lg-pagina">
            <style>{CSS_LOGIN}</style>
            <div className="lg-cartao">
                <div className="lg-icone"><SuporteCasa/></div>
                <div className="lg-titulo">{enviado ? 'Cadastro enviado' : 'Criar conta'}</div>
                <div className="lg-sub">Suporte Imobiliário</div>
                {enviado ? (
                    <div className="lg-aviso">
                        Agora é só aguardar: você poderá entrar com seu e-mail e senha assim que um
                        administrador aprovar o cadastro.
                    </div>
                ) : (
                    <Form onFinish={onFinish} layout="vertical" requiredMark={false}>
                        <Form.Item label="Nome completo" name="name"
                                   rules={[{required: true, whitespace: true, message: 'Digite seu nome.'}, {max: 120}]}>
                            <Input prefix={<UserOutlined {...icone}/>} placeholder="Seu nome" autoComplete="name"/>
                        </Form.Item>
                        <Form.Item label="E-mail" name="mail"
                                   rules={[{required: true, message: 'Digite seu e-mail.'}, {type: 'email', message: 'E-mail inválido.'}]}>
                            <Input prefix={<MailOutlined {...icone}/>} placeholder="nome@empresa.com" autoComplete="username"/>
                        </Form.Item>
                        <Form.Item label="Banco que opera" name="bankType"
                                   rules={[{required: true, message: 'Escolha o banco que você opera.'}]}>
                            <Select placeholder="Selecione" size="large" options={bankTypeOptions}/>
                        </Form.Item>
                        <Form.Item label="Senha" name="password"
                                   rules={[{required: true, message: 'Digite uma senha.'}, {min: 8, message: 'Use pelo menos 8 caracteres.'}, {max: 72, message: 'Use no máximo 72 caracteres.'}]}>
                            <Input.Password prefix={<LockOutlined {...icone}/>} placeholder="Mínimo de 8 caracteres" autoComplete="new-password"/>
                        </Form.Item>
                        <Form.Item label="Repetir a senha" name="passwordConfirm" dependencies={['password']}
                                   rules={[
                                       {required: true, message: 'Repita a senha.'},
                                       ({getFieldValue}) => ({
                                           validator: (_, value) => !value || value === getFieldValue('password')
                                               ? Promise.resolve()
                                               : Promise.reject(new Error('As senhas não são iguais.')),
                                       }),
                                   ]}>
                            <Input.Password prefix={<LockOutlined {...icone}/>} placeholder="Digite a senha de novo" autoComplete="new-password"/>
                        </Form.Item>
                        <Form.Item>
                            <Button type="primary" htmlType="submit" block loading={enviando}>
                                {enviando ? 'Enviando...' : 'Criar conta'}
                            </Button>
                        </Form.Item>
                    </Form>
                )}
                <Link to="/login" className="lg-esqueci">Voltar para o login</Link>
            </div>
        </div>
    )
}

export default Signup
