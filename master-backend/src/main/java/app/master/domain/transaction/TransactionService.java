package app.master.domain.transaction;

import app.master.domain.transaction.dto.TransactionRequestDTO;
import app.master.domain.transaction.dto.TransactionResponseDTO;
import app.master.domain.category.Category;
import app.master.domain.user.User;
import app.master.domain.category.CategoryRepository;
import app.master.domain.user.UserRepository;
import jakarta.transaction.Transactional;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final TransactionConverter converter;

    public TransactionService(TransactionRepository transactionRepository,
                              CategoryRepository categoryRepository,
                              UserRepository userRepository,
                              TransactionConverter converter) {
        this.transactionRepository = transactionRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.converter = converter;
    }

    private User getAuthenticatedUser() {
        var email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Usuário não encontrado"));
    }

    @Transactional
    public TransactionResponseDTO createTransaction(TransactionRequestDTO dto){
        User loggedUser = getAuthenticatedUser();
        Category category = categoryRepository.findById(dto.categoryId())
                .orElseThrow(() -> new RuntimeException("Categoria não encontrada"));

        //segurança - IDOR
        if (category.getUser() != null && !category.getUser().getEmail().equals(loggedUser.getEmail())){
            throw new RuntimeException("Acesso negado: Esta categoria não pertence a você.");
        }

        Transaction transaction = converter.toEntity(dto, loggedUser, category);

        Transaction savedTransaction = transactionRepository.save(transaction);
        return converter.toResponseDTO(savedTransaction);
    }

    public List<TransactionResponseDTO> listMyTransactions() {
        var email = SecurityContextHolder.getContext().getAuthentication().getName();
        List<Transaction> transactions = transactionRepository.findByUser_EmailOrderByDateDesc(email);

        return transactions.stream()
                .map(transaction -> converter.toResponseDTO(transaction))
                .toList();
    }

    @Transactional
    public void deleteTransaction(UUID id) {
        User loggedUser = getAuthenticatedUser();

        Transaction transaction = transactionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Transação não encontrada"));

        if (!transaction.getUser().getEmail().equals(loggedUser.getEmail())) {
            throw new RuntimeException("Acesso negado: Esta transação não pertence a você.");
        }

        transactionRepository.delete(transaction); // Aqui pode ser Hard Delete mesmo!
    }
    // criar transação -> procurar categoria -> verifica usuario -> montar transação com infos do front -> salva
}
