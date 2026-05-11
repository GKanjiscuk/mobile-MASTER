export function validatePixKey(key: string): { isValid: boolean; message: string } {
  const clean = key.trim();

  if (!clean) {
    return { isValid: false, message: "Por favor, insira a sua chave Pix." };
  }

  if (clean.includes('@')) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (emailRegex.test(clean)) return { isValid: true, message: "" };
    return { isValid: false, message: "O formato do e-mail é inválido." };
  }

  
  if (clean.length === 36 && clean.includes('-')) {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (uuidRegex.test(clean)) return { isValid: true, message: "" };
    return { isValid: false, message: "Formato de chave aleatória inválido." };
  }

  
  const numbersOnly = clean.replace(/\D/g, '');

  
  if (clean.startsWith('+') || clean.includes('(') || (numbersOnly.length >= 10 && numbersOnly.length <= 13 && numbersOnly.length !== 11)) {
    if (numbersOnly.length >= 10 && numbersOnly.length <= 13) {
      return { isValid: true, message: "" };
    }
    return { isValid: false, message: "Telefone inválido. Verifique o DDD (ex: 11999999999)." };
  }

  
  if (numbersOnly.length === 11) {
    if (/^(\d)\1{10}$/.test(numbersOnly)) return { isValid: false, message: "Este CPF é inválido." };
    return { isValid: true, message: "" };
  }

  
  if (numbersOnly.length === 14) {
    if (/^(\d)\1{13}$/.test(numbersOnly)) return { isValid: false, message: "Este CNPJ é inválido." };
    return { isValid: true, message: "" };
  }

  return { isValid: false, message: "Formato desconhecido. Verifique se é CPF, CNPJ, E-mail, Telefone ou Aleatória." };
}

export function detectAndSanitizePixKey(rawKey: string): string {
  let clean = rawKey.trim();
  
  if (clean.includes('@')) return clean;
  
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (uuidRegex.test(clean)) return clean;
  
  const numbersOnly = clean.replace(/\D/g, '');
  
  if (clean.startsWith('+') || clean.includes('(')) {
    return clean.startsWith('+') ? clean.replace(/[^\d+]/g, '') : '+55' + numbersOnly;
  }

  if (numbersOnly.length === 11 || numbersOnly.length === 14) {
    return numbersOnly;
  }
  
  if (numbersOnly.length >= 10 && numbersOnly.length <= 13) {
    if (numbersOnly.startsWith('55')) return '+' + numbersOnly;
    return '+55' + numbersOnly; 
  }
  
  return clean; 
}

export function generatePixPayload(key: string, name: string, city: string, amount: number, txid: string = "***"): string {
  const formatLength = (val: string) => val.length.toString().padStart(2, '0');
  const tlv = (id: string, val: string) => `${id}${formatLength(val)}${val}`;

  const cleanName = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").substring(0, 25);
  const cleanCity = city.normalize("NFD").replace(/[\u0300-\u036f]/g, "").substring(0, 15);

  const gui = tlv("00", "br.gov.bcb.pix");
  const chave = tlv("01", key);
  const merchantAccount = tlv("26", gui + chave);
  const merchantCategory = tlv("52", "0000");
  const currency = tlv("53", "986");
  const amountStr = amount.toFixed(2);
  const transactionAmount = tlv("54", amountStr);
  const country = tlv("58", "BR");
  const merchantName = tlv("59", cleanName);
  const merchantCity = tlv("60", cleanCity);
  const additionalData = tlv("62", tlv("05", txid));

  const payload = `000201${merchantAccount}${merchantCategory}${currency}${transactionAmount}${country}${merchantName}${merchantCity}${additionalData}6304`;

  let crc = 0xFFFF;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) crc = (crc << 1) ^ 0x1021;
      else crc = crc << 1;
    }
  }
  const crcStr = (crc & 0xFFFF).toString(16).toUpperCase().padStart(4, '0');
  
  return payload + crcStr;
}