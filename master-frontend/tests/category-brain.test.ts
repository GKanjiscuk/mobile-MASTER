import { renderHook, act } from '@testing-library/react-native';
import { useCategoryBrain } from '../hooks/use-category-brain';
import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

describe('Suite de Testes: Motor Inteligente de Categorias (Brain)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('deve inicializar com o cérebro vazio e não sugerir nada inicialmente', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce(null);
    const { result } = await renderHook(() => useCategoryBrain());
    expect(result.current.suggestCategory("ifood")).toBeNull();
  });

  // Cobre linha 19 — storage com dados na inicialização carrega no estado
  it('deve carregar o cérebro do AsyncStorage ao inicializar', async () => {
    const savedBrain = JSON.stringify({ netflix: 'cat-lazer' });
    (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce(savedBrain);

    const { result } = await renderHook(() => useCategoryBrain());

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.suggestCategory("netflix")).toBe('cat-lazer');
  });

  it('deve mapear e sugerir a categoria correta com base no dicionário inteligente', async () => {
    const { result } = await renderHook(() => useCategoryBrain());
    const mockCategories = [
      { id: 'cat-100', name: 'Alimentação' },
      { id: 'cat-200', name: 'Transporte' }
    ];
    await act(async () => {
      await result.current.seedLocalBrain(mockCategories);
    });
    expect(result.current.suggestCategory("almoço no ifood")).toBe('cat-100');
    expect(result.current.suggestCategory("pizza de sexta")).toBe('cat-100');
    expect(result.current.suggestCategory("uber para a faculdade")).toBe('cat-200');
  });

  // Cobre branch do seedLocalBrain quando storage já tem dados — não sobrescreve
  it('não deve sobrescrever palavras já aprendidas no seedLocalBrain', async () => {
    const existingBrain = JSON.stringify({ ifood: 'cat-antigo' });
    // getItem é chamado 2x: 1ª pelo useEffect, 2ª pelo seedLocalBrain
    (AsyncStorage.getItem as jest.Mock)
      .mockResolvedValueOnce(existingBrain)  // useEffect
      .mockResolvedValueOnce(existingBrain); // seedLocalBrain

    const { result } = await renderHook(() => useCategoryBrain());

    await act(async () => {
      await result.current.seedLocalBrain([{ id: 'cat-novo', name: 'Alimentação' }]);
    });

    expect(result.current.suggestCategory("ifood")).toBe('cat-antigo');
  });

  // Cobre linha 84 — catch do seedLocalBrain quando AsyncStorage.getItem lança na 2ª chamada
  it('deve capturar erros silenciosamente no seedLocalBrain', async () => {
    // 1ª chamada (useEffect): resolve normal
    // 2ª chamada (seedLocalBrain): rejeita e cai no catch
    (AsyncStorage.getItem as jest.Mock)
      .mockResolvedValueOnce(null)
      .mockRejectedValueOnce(new Error("Storage indisponível"));

    const { result } = await renderHook(() => useCategoryBrain());

    await expect(
      act(async () => {
        await result.current.seedLocalBrain([{ id: 'cat-100', name: 'Alimentação' }]);
      })
    ).resolves.not.toThrow();
  });

  it('deve aprender uma nova palavra após o utilizador registar uma despesa desconhecida', async () => {
    const { result } = await renderHook(() => useCategoryBrain());
    await act(async () => {
      await result.current.learnCategory("zara shopping", "cat-300");
    });
    expect(AsyncStorage.setItem).toHaveBeenCalled();
    expect(result.current.suggestCategory("zara")).toBe('cat-300');
  });

  it('não deve aprender palavras de lixo (stop words)', async () => {
    const { result } = await renderHook(() => useCategoryBrain());
    await act(async () => {
      await result.current.learnCategory("pagamento faculdade", "cat-400");
    });
    expect(result.current.suggestCategory("pagamento")).toBeNull();
  });

  // Cobre branch de suggestCategory — correspondência parcial (prefixo com 4+ chars)
  it('deve sugerir categoria por correspondência parcial da última palavra', async () => {
    const { result } = await renderHook(() => useCategoryBrain());
    await act(async () => {
      await result.current.learnCategory("netflix streaming", "cat-lazer");
    });
    expect(result.current.suggestCategory("netf")).toBe('cat-lazer');
  });

  // Cobre branch de suggestCategory — descrição muito curta (< 3 chars)
  it('deve retornar null se a descrição for muito curta', async () => {
    const { result } = await renderHook(() => useCategoryBrain());
    expect(result.current.suggestCategory("ab")).toBeNull();
  });

  // Cobre branch de learnCategory — não reaprender palavra já existente
  it('não deve sobrescrever uma palavra já aprendida no learnCategory', async () => {
    const { result } = await renderHook(() => useCategoryBrain());
    await act(async () => {
      await result.current.learnCategory("zara shopping", "cat-300");
    });
    const callCountAfterFirst = (AsyncStorage.setItem as jest.Mock).mock.calls.length;

    await act(async () => {
      await result.current.learnCategory("zara outlet", "cat-999");
    });

    expect((AsyncStorage.setItem as jest.Mock).mock.calls.length).toBe(callCountAfterFirst);
    expect(result.current.suggestCategory("zara")).toBe('cat-300');
  });
});