import { useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

interface Category {
  id: string;
  name: string;
}

// Mudei a chave para V2 para resetar o cache antigo e forçar a nova semente a nascer!
const BRAIN_STORAGE_KEY = "master_brain_v2"; 

export function useCategoryBrain() {
  const [localBrain, setLocalBrain] = useState<Record<string, string>>({});

  useEffect(() => {
    const loadBrain = async () => {
      const brainString = await AsyncStorage.getItem(BRAIN_STORAGE_KEY);
      if (brainString) {
        setLocalBrain(JSON.parse(brainString));
      }
    };
    loadBrain();
  }, []);

  const seedLocalBrain = async (fetchedCategories: Category[]) => {
    try {
      const brainString = await AsyncStorage.getItem(BRAIN_STORAGE_KEY);
      let brain = brainString ? JSON.parse(brainString) : {};
      let brainUpdated = false;

      // 🧠 DICIONÁRIO INTELIGENTE AGRUPADO
      // Agora tem 'identificadores' múltiplos. Se o nome da categoria bater com QUALQUER UM deles, ganha todas as keywords!
      const smartMappings = [
        {
          identifiers: ["aliment", "comida", "refeicao", "supermercado", "mercado"],
          keywords: ["ifood", "mercado", "padaria", "restaurante", "pizza", "hamburguer", "acougue", "comida", "lanchonete", "supermercado", "carrefour", "assai", "mcdonalds", "bk", "sorvete", "almoco", "janta", "lanche", "pastel", "rappi", "ze delivery"]
        },
        {
          identifiers: ["transporte", "veiculo", "carro", "mobilidade", "locomocao"],
          keywords: ["uber", "99", "onibus", "metro", "trem", "posto", "gasolina", "combustivel", "estacionamento", "taxi", "pedagio", "sem parar", "veloe", "ipva", "mecanico", "oficina"]
        },
        {
          identifiers: ["moradia", "casa", "residencia", "lar", "contas"],
          keywords: ["aluguel", "luz", "agua", "internet", "condominio", "energia", "enel", "vivo", "claro", "iptu", "copel", "reforma", "moveis", "faxina", "limpeza"]
        },
        {
          identifiers: ["saude", "medico", "bem estar", "farmacia"],
          keywords: ["farmacia", "medico", "consulta", "exame", "terapia", "dentista", "drogasil", "pague menos", "remedio", "psicologo", "unimed", "hospital"]
        },
        {
          identifiers: ["lazer", "entretenimento", "diversao", "assinatura"],
          keywords: ["cinema", "ingresso", "show", "netflix", "spotify", "jogo", "psn", "xbox", "bar", "festa", "balada", "clube", "prime", "hbo", "disney"]
        },
        {
          identifiers: ["educa", "estudo", "ensino", "curso"],
          keywords: ["escola", "faculdade", "curso", "livro", "mensalidade", "alura", "udemy", "material", "caderno"]
        }
      ];

      fetchedCategories.forEach(cat => {
        // Normaliza o nome da categoria tirando acentos e colocando minúsculas
        const catName = cat.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        
        smartMappings.forEach(group => {
          // Se o nome da categoria contém algum dos identificadores deste grupo...
          const isMatch = group.identifiers.some(identifier => catName.includes(identifier));
          
          if (isMatch) {
            group.keywords.forEach(word => {
              if (!brain[word]) {
                brain[word] = cat.id; 
                brainUpdated = true;
              }
            });
          }
        });
      });

      if (brainUpdated) {
        setLocalBrain(brain);
        await AsyncStorage.setItem(BRAIN_STORAGE_KEY, JSON.stringify(brain));
      }
    } catch (e) {
      console.log("Erro ao semear o cérebro", e);
    }
  };

  const suggestCategory = (description: string): string | null => {
    // Normaliza a entrada (tira acentos)
    const cleanText = description.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (cleanText.length < 3) return null;

    // Divide a frase em palavras ("Almoço no ifood" vira ["almoco", "no", "ifood"])
    const words = cleanText.split(/\s+/); 

    // PRIORIDADE 1: Correspondência EXATA da palavra
    // Varre todas as palavras digitadas. Se achou no dicionário, retorna na hora.
    for (const word of words) {
      if (localBrain[word]) {
        return localBrain[word];
      }
    }

    // PRIORIDADE 2: Correspondência PARCIAL (Adivinhação enquanto digita)
    // Só tenta adivinhar a última palavra que está a ser escrita e SÓ se tiver 4 letras ou mais.
    // Isso evita que "com" vire "combustível". Mas permite que "comb" ou "comi" ativem.
    const lastWord = words[words.length - 1];
    if (lastWord.length >= 4) {
      const partialMatch = Object.keys(localBrain).find(k => k.startsWith(lastWord));
      if (partialMatch) return localBrain[partialMatch];
    }

    return null;
  };

  const learnCategory = async (description: string, categoryId: string) => {
    // Pega a primeira palavra útil
    const words = description.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/\s+/);
    const firstWord = words[0];
    
    // FILTRO DE LIXO: O cérebro não deve aprender essas palavras genéricas
    const STOP_WORDS = ["compra", "pagamento", "pgto", "pix", "transferencia", "transf", "boleto", "cartao", "parcela", "loja"];

    if (firstWord.length >= 4 && !STOP_WORDS.includes(firstWord) && !localBrain[firstWord]) {
      const updatedBrain = { ...localBrain, [firstWord]: categoryId };
      setLocalBrain(updatedBrain);
      await AsyncStorage.setItem(BRAIN_STORAGE_KEY, JSON.stringify(updatedBrain));
    }
  };

  return { seedLocalBrain, suggestCategory, learnCategory };
}