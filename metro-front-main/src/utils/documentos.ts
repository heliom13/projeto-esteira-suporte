// Validação de CPF e CNPJ pelos dígitos verificadores (mesma regra da Receita).
// Substitui a biblioteca cpf-cnpj-validator, que dependia de um pacote abandonado.

const soDigitos = (valor: string | number | null | undefined) => String(valor ?? '').replace(/\D/g, '');

/** Dígito verificador pelo módulo 11 com os pesos dados. */
function digito(numeros: string, pesos: number[]): number {
    const soma = pesos.reduce((total, peso, i) => total + Number(numeros[i]) * peso, 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
}

export const cpf = {
    isValid(valor: string | number | null | undefined): boolean {
        const n = soDigitos(valor);
        if (n.length !== 11 || /^(\d)\1{10}$/.test(n)) return false;
        const d1 = digito(n, [10, 9, 8, 7, 6, 5, 4, 3, 2]);
        const d2 = digito(n, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
        return d1 === Number(n[9]) && d2 === Number(n[10]);
    },
};

export const cnpj = {
    isValid(valor: string | number | null | undefined): boolean {
        const n = soDigitos(valor);
        if (n.length !== 14 || /^(\d)\1{13}$/.test(n)) return false;
        const d1 = digito(n, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
        const d2 = digito(n, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
        return d1 === Number(n[12]) && d2 === Number(n[13]);
    },
};
