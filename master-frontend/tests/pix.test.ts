import { validatePixKey, detectAndSanitizePixKey, generatePixPayload } from '../utils/pix';

describe('Suite de Testes: Motor PIX (Validação e Payload)', () => {

  describe('validatePixKey()', () => {
    it('deve validar corretamente uma chave de e-mail', () => {
      const result = validatePixKey('giovanni@master.com');
      expect(result.isValid).toBe(true);
      expect(result.message).toBe("");
    });

    it('deve rejeitar um e-mail com formato inválido', () => {
      const result = validatePixKey('giovanni@mastercom');
      expect(result.isValid).toBe(false);
      expect(result.message).toContain("formato do e-mail é inválido");
    });

    it('deve validar corretamente uma Chave Aleatória (UUID)', () => {
      const result = validatePixKey('123e4567-e89b-12d3-a456-426614174000');
      expect(result.isValid).toBe(true);
    });

    // NOVO: UUID com formato inválido (36 chars com hífen mas regex falha) — cobre linha 18
    it('deve rejeitar um UUID com formato inválido', () => {
      const result = validatePixKey('ZZZZZZZZ-e89b-12d3-a456-426614174000');
      expect(result.isValid).toBe(false);
      expect(result.message).toContain("Formato de chave aleatória inválido");
    });

    it('deve rejeitar um CPF com todos os números iguais', () => {
      const result = validatePixKey('111.111.111-11');
      expect(result.isValid).toBe(false);
      expect(result.message).toContain("CPF é inválido");
    });

    // NOVO: CPF válido (11 dígitos, não repetido) — cobre linha 35
    it('deve validar um CPF com formato correto', () => {
      const result = validatePixKey('123.456.789-09');
      expect(result.isValid).toBe(true);
    });

    // NOVO: CNPJ válido — cobre linha 41
    it('deve validar um CNPJ com formato correto', () => {
      const result = validatePixKey('12.345.678/0001-95');
      expect(result.isValid).toBe(true);
    });

    // NOVO: CNPJ com todos os números iguais — cobre linha 40
    it('deve rejeitar um CNPJ com todos os números iguais', () => {
      const result = validatePixKey('11.111.111/1111-11');
      expect(result.isValid).toBe(false);
      expect(result.message).toContain("CNPJ é inválido");
    });

    it('deve rejeitar quando a chave estiver vazia', () => {
      const result = validatePixKey('   ');
      expect(result.isValid).toBe(false);
      expect(result.message).toContain("insira a sua chave Pix");
    });

    // NOVO: Telefone com + mas dígitos insuficientes — cobre linha 29
    it('deve rejeitar telefone com + mas dígitos insuficientes', () => {
      const result = validatePixKey('+551');
      expect(result.isValid).toBe(false);
      expect(result.message).toContain("Telefone inválido");
    });

    // NOVO: Formato completamente desconhecido — cobre linha 44
    it('deve rejeitar formato desconhecido', () => {
      const result = validatePixKey('abc-xyz');
      expect(result.isValid).toBe(false);
      expect(result.message).toContain("Formato desconhecido");
    });
  });

  describe('detectAndSanitizePixKey()', () => {
    it('deve limpar a formatação de um telefone e adicionar o DDI do Brasil (+55)', () => {
      const cleanPhone = detectAndSanitizePixKey('(11) 98888-7777');
      expect(cleanPhone).toBe('+5511988887777');
    });

    it('deve manter o +55 se o utilizador já o tiver digitado', () => {
      const cleanPhone = detectAndSanitizePixKey('+55 11 98888-7777');
      expect(cleanPhone).toBe('+5511988887777');
    });

    it('deve remover espaços vazios ao redor de um e-mail', () => {
      expect(detectAndSanitizePixKey('  teste@master.com  ')).toBe('teste@master.com');
    });

    // NOVO: UUID passado direto — cobre linha 53
    it('deve retornar um UUID sem modificações', () => {
      const uuid = '123e4567-e89b-12d3-a456-426614174000';
      expect(detectAndSanitizePixKey(uuid)).toBe(uuid);
    });

    // NOVO: CPF puro (11 dígitos) — cobre linha 62
    it('deve retornar CPF sem formatação', () => {
      expect(detectAndSanitizePixKey('123.456.789-09')).toBe('12345678909');
    });

    // NOVO: CNPJ puro (14 dígitos) — cobre linha 62
    it('deve retornar CNPJ sem formatação', () => {
      expect(detectAndSanitizePixKey('12.345.678/0001-95')).toBe('12345678000195');
    });

    // NOVO: número com DDI 55 já embutido (10-13 dígitos começando com 55) — cobre linha 66
    it('deve adicionar + quando o número já começa com 55', () => {
      expect(detectAndSanitizePixKey('5511988887777')).toBe('+5511988887777');
    });

    // NOVO: fallback para string desconhecida — cobre linha 70
    it('deve retornar a chave sem modificar quando não reconhece o formato', () => {
      expect(detectAndSanitizePixKey('chave-aleatoria-desconhecida')).toBe('chave-aleatoria-desconhecida');
    });
  });

  describe('generatePixPayload()', () => {
    it('deve gerar um payload BR Code que contenha os dados do recebedor e o valor', () => {
      const payload = generatePixPayload('teste@master.com', 'Giovanni Kanjiscuk', 'Sao Jose', 150.50, 'TX123');
      expect(payload).toContain('teste@master.com');
      expect(payload).toContain('150.50');
      expect(payload).toContain('TX123');
      expect(payload).toContain('Giovanni Kanjiscuk');
      const crcSection = payload.substring(payload.length - 8, payload.length - 4);
      expect(crcSection).toBe('6304');
    });

    it('deve calcular o CRC16 final garantindo que o tamanho da string aumenta em 4 caracteres hexadecimais', () => {
      const payload = generatePixPayload('chave', 'Nome', 'Cidade', 10.00);
      const crcHex = payload.slice(-4);
      expect(crcHex).toMatch(/^[0-9A-F]{4}$/);
    });
  });

});