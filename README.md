# 🚀 MASTER - Gestão Financeira Inteligente

![React Native](https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Expo](https://img.shields.io/badge/Expo-1B1F23?style=for-the-badge&logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Java](https://img.shields.io/badge/Java-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-6DB33F?style=for-the-badge&logo=spring-boot&logoColor=white)
![Jest](https://img.shields.io/badge/Jest-C21325?style=for-the-badge&logo=jest&logoColor=white)

O **MASTER** é um ecossistema completo de gestão financeira pessoal desenvolvido com foco em alta performance, segurança de dados e usabilidade. O aplicativo oferece recursos avançados como rateio de despesas, categorização inteligente baseada em IA local (Category Brain), simulação de juros compostos e processamento de pagamentos PIX.

---

## 🏗️ Diagrama de Arquitetura

O sistema adota uma arquitetura *Client-Server* baseada em serviços RESTful, garantindo baixo acoplamento e alta escalabilidade.

```mermaid
graph TD
    subgraph Mobile Client - React Native / Expo
        UI[Interfaces & Componentes]
        FF[Arquitetura Feature-First]
        Brain[Motor Inteligente de Categorias]
        SecureStore[(Expo Secure Store)]
        LocalDB[(AsyncStorage - Cache local)]
        
        UI --> FF
        FF --> Brain
        FF --> SecureStore
        FF --> LocalDB
    end

    subgraph Backend - Java Spring Boot
        Security[Spring Security & JWT]
        REST[Controladores REST]
        Services[Lógica de Negócio & Serviços]
        JPA[Spring Data JPA]
        
        REST --> Security
        Security --> Services
        Services --> JPA
    end

    subgraph Database
        SQL[(Banco de Dados Relacional)]
    end

    %% Integrações e Fluxo de Dados
    FF -- "Requisições HTTPS (JSON)" --> REST
    JPA -- "Queries SQL" --> SQL
    
    %% Mock External API
    FF -. "Simulação OAuth 2.0" .-> OpenFinance[Open Finance Mock API]
```

---

## 🔐 Decisões de Segurança e Privacidade

Sistemas financeiros exigem rigor absoluto no tratamento de dados. As seguintes decisões arquiteturais foram adotadas para garantir a segurança da informação:

1. **Autenticação Biométrica e Enclave Seguro:** O acesso ao aplicativo requer dupla verificação local (PIN Padrão ou Biometria via FaceID/TouchID). Utiliza-se a biblioteca `expo-local-authentication` para delegar a validação da identidade diretamente ao hardware seguro do dispositivo móvel.

2. **Cofre de Credenciais (Zero-Knowledge parcial):** Tokens de sessão (JWT) devolvidos pelo Spring Security **nunca** são persistidos em formato de texto limpo (plain text). O armazenamento ocorre na `expo-secure-store`, que criptografa os dados utilizando a **Keystore** (Android) e a **Keychain** (iOS).

3. **Criptografia de Senhas (Hashing):** O Backend Java aplica o algoritmo de hash **BCrypt** antes da persistência no banco de dados. Isso impede a engenharia reversa das credenciais, garantindo que nem mesmo os administradores da base de dados possuam acesso às senhas originais.

4. **Isolamento de Dados Bancários (Mock API):** A funcionalidade de "Importação de Fatura" utiliza um fluxo simulado de Open Finance (OAuth 2.0), trafegando apenas tokens efémeros (`X-Mock-Token`). O sistema foi desenhado de ponta a ponta para **nunca** solicitar ou armazenar credenciais bancárias reais do utilizador.

5. **Comunicação Criptografada:** Todas as requisições entre o frontend e o backend trafegam obrigatoriamente sobre o protocolo **HTTPS** (TLS/SSL), prevenindo ataques de interceção do tipo *Man-in-the-Middle (MitM)*.

---

## 🛠️ Instruções de Setup e Execução

### Pré-requisitos

- **Node.js** (v18 ou superior)
- **Java JDK** (v17 ou superior)
- **Maven** (para gestão de dependências do backend)
- Aplicativo **Expo Go** instalado no smartphone (ou emulador configurado)

### 1. Inicializando o Backend (Java / Spring Boot)

```bash
# 1. Clone o repositório e acesse a pasta do backend
git clone https://github.com/seu-usuario/master-finance.git
cd master-finance/backend

# 2. Configure as variáveis de ambiente do Banco de Dados
# Edite o arquivo src/main/resources/application.properties com as suas credenciais

# 3. Execute a aplicação (a porta padrão é a 8080)
./mvnw spring-boot:run
```

### 2. Inicializando o Frontend (React Native / Expo)

```bash
# 1. Acesse a pasta do frontend
cd ../master-frontend

# 2. Instale as dependências do projeto
npm install

# 3. Configure a URL da API
# Crie um arquivo .env na raiz do frontend com o seguinte conteúdo:
EXPO_PUBLIC_API_URL=http://SEU_IP_LOCAL:8080/api

# 4. Inicie o servidor do Expo
npx expo start -c
```

> Após iniciar o Expo, faça a leitura do QR Code utilizando a câmara do seu smartphone ou pressione `a` para rodar no emulador Android / `i` para iOS.

---

## 🧪 Qualidade de Software e Testes

O MASTER foi desenvolvido sob a cultura de **Test-Driven Development (TDD)** e código limpo. A cobertura de testes garante a integridade de rotinas críticas.

### Frontend (Jest & React Native Testing Library)

- Testes de validação de Expressões Regulares e Geração de Payload PIX (BR Code e validação de CRC16)
- Testes isolados da matemática financeira (Simulação de Juros Compostos e Rateio de Despesas)
- Testes de estado no Motor Inteligente de Categorias (Cérebro Local)

```bash
npm test -- --coverage
```

### Backend (JUnit 5 & Mockito)

- Testes unitários para regras de negócio (Services) sem dependência do banco de dados relacional
- Testes de integração na camada de segurança (JWT e BCrypt)

```bash
./mvnw test
```

---

## 🎓 Autoria e Contexto Académico

Este projeto é fruto da disciplina de Programação de Dispositivos Móveis 1 do **4º Semestre do curso de Desenvolvimento de Software Multiplataforma** na **FATEC São José dos Campos - Prof. Jessen Vidal**.

**Desenvolvido por:** Giovanni Kanjiscuk
