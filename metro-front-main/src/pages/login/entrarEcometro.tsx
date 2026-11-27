import {useEffect, useState} from 'react'
import {Button, Spin, Typography} from 'antd'
import {useNavigate} from 'react-router-dom'
import {useAuth} from '../../contexts/AuthContext'
import {apiLogin} from '../../services/api'
import {ECOMETRO_ENTRAR} from './ecometro'

const {Title, Text} = Typography

// Chegada pelo EcoMetro: o passe vem depois do "#" (fica fora dos registros do
// servidor), e trocado por uma sessao da Esteira e a pessoa segue para o sistema.
const EntrarEcometro = () => {
    const navigate = useNavigate()
    const {authenticate} = useAuth()
    const [erro, setErro] = useState<string | null>(null)

    useEffect(() => {
        const passe = window.location.hash.slice(1)
        window.history.replaceState(null, '', window.location.pathname)
        if (!passe) {
            setErro('Abra o Processos Metro pelo botão no EcoMetro.')
            return
        }
        apiLogin
            .post('v1/auth/ecometro', {token: passe})
            .then((response) => {
                localStorage.setItem('token', response.data.token)
                authenticate(response.data.token)
                navigate('/', {replace: true})
            })
            .catch((error) => {
                setErro(error?.response?.data?.erro || 'Não foi possível entrar pelo EcoMetro. Tente de novo.')
            })
    }, [authenticate, navigate])

    return (
        <div style={{display: 'flex', justifyContent: 'center', alignItems: 'center', backgroundColor: '#B3D3E2', width: '100%', height: '100%'}}>
            <div style={{background: '#fff', borderRadius: 8, padding: '32px 40px', minWidth: 360, textAlign: 'center'}}>
                <Title level={3}>Processos Metro</Title>
                {erro ? (
                    <>
                        <Text type="danger" style={{display: 'block', marginBottom: 16}}>{erro}</Text>
                        <Button type="primary" href={ECOMETRO_ENTRAR} block>Entrar pelo EcoMetro</Button>
                    </>
                ) : (
                    <>
                        <Spin/>
                        <Text style={{display: 'block', marginTop: 12}}>Entrando com a sua conta do EcoMetro…</Text>
                    </>
                )}
            </div>
        </div>
    )
}

export default EntrarEcometro
