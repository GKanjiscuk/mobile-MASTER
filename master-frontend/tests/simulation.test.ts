import { simulateInvestment } from '../utils/calculations';

describe('Suite de Testes: Simulador de Juros Compostos', () => {

  it('deve formatar corretamente os valores em Reais (BR) e calcular os juros anuais', () => {
    
    const result = simulateInvestment("1.000,00", "0", "10", "1", "YEARLY", "YEARS");
    
    expect(result).not.toBeNull();
    
    expect(Math.round(result!.total)).toBe(1100); 
    expect(result!.invested).toBe(1000);
    expect(Math.round(result!.interest)).toBe(100);
  });

  it('deve calcular corretamente com aportes mensais e taxa mensal', () => {
    
    const result = simulateInvestment("0", "100", "1", "12", "MONTHLY", "MONTHS");
    
    expect(result).not.toBeNull();
    expect(result!.invested).toBe(1200); 
    
    expect(result!.total).toBeGreaterThan(1200);
    expect(result!.interest).toBeGreaterThan(0);
  });

  it('deve retornar apenas o valor investido se a taxa de juros for 0', () => {
    
    const result = simulateInvestment("500", "100", "0", "5", "MONTHLY", "MONTHS");
    
    expect(result).not.toBeNull();
    expect(result!.invested).toBe(1000); 
    expect(result!.total).toBe(1000);
    expect(result!.interest).toBe(0);
  });

  it('deve retornar null se o tempo (prazo) for zero', () => {
    const result = simulateInvestment("1000", "0", "10", "0", "YEARLY", "YEARS");
    expect(result).toBeNull();
  });
});