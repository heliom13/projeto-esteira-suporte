// Tipo de banco que o correspondente opera (User.BankType na API).
export const bankTypeOptions = [
    {value: 'PRIVADOS', label: 'Bancos Privados'},
    {value: 'CAIXA', label: 'Caixa'},
]

export const bankTypeLabel = (value?: string | null) =>
    bankTypeOptions.find((option) => option.value === value)?.label ?? '—'
