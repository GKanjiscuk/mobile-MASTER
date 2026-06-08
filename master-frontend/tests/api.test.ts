import { apiFetch } from '../services/api';
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';

jest.mock('expo-secure-store');
jest.mock('expo-router', () => ({
  router: { replace: jest.fn() }
}));

global.fetch = jest.fn();

describe('Suite de Testes: Intercetor de API e Segurança JWT', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('deve injetar o token JWT no cabeçalho (Authorization) da requisição', async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue('token-secreto-123');
    (global.fetch as jest.Mock).mockResolvedValue({
      status: 200,
      json: async () => ({ success: true })
    });

    await apiFetch('/transactions');

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/transactions'),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer token-secreto-123',
        }),
      })
    );
  });

  it('deve executar o logout de segurança (apagar token e redirecionar) se receber 401', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({ status: 401 });

    await expect(apiFetch('/transactions')).rejects.toThrow("Sessão expirada");

    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('master_jwt_token');
    expect(router.replace).toHaveBeenCalledWith('/login');
  });

  // NOVO: cobre linha 28 — catch interno quando router.replace lança exceção
  it('deve continuar o fluxo e lançar "Sessão expirada" mesmo se router.replace falhar', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({ status: 401 });
    (router.replace as jest.Mock).mockImplementationOnce(() => {
      throw new Error("Contexto de navegação indisponível");
    });

    await expect(apiFetch('/transactions')).rejects.toThrow("Sessão expirada");

    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('master_jwt_token');
  });

  // NOVO: cobre o branch do status 403 (mesma lógica do 401)
  it('deve executar o logout de segurança se receber 403', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({ status: 403 });

    await expect(apiFetch('/transactions')).rejects.toThrow("Sessão expirada");

    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('master_jwt_token');
    expect(router.replace).toHaveBeenCalledWith('/login');
  });

  // NOVO: cobre o branch sem token (Authorization não deve ser enviado)
  it('não deve enviar Authorization quando não há token salvo', async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);
    (global.fetch as jest.Mock).mockResolvedValue({ status: 200 });

    await apiFetch('/public-endpoint');

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/public-endpoint'),
      expect.objectContaining({
        headers: expect.not.objectContaining({
          Authorization: expect.anything(),
        }),
      })
    );
  });
});