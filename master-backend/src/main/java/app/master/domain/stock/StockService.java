package app.master.domain.stock;

import app.master.domain.stock.dto.*;
import app.master.domain.user.User;
import app.master.domain.user.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

@Service
public class StockService {

    private final UserStockRepository userStockRepository;
    private final UserRepository userRepository;
    private final RestTemplate restTemplate;

    @Value("${api.yahoo.finance.url:https://query1.finance.yahoo.com/v8/finance/chart/}")
    private String yahooFinanceApiUrl;

    public StockService(UserStockRepository userStockRepository, UserRepository userRepository) {
        this.userStockRepository = userStockRepository;
        this.userRepository = userRepository;


        this.restTemplate = new RestTemplate();
        this.restTemplate.getInterceptors().add((request, body, execution) -> {
            request.getHeaders().add("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)");
            request.getHeaders().add("Accept", "application/json");
            return execution.execute(request, body);
        });
    }

    private User getAuthenticatedUser() {
        var email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Usuário não encontrado"));
    }

    @Transactional
    public void addFavoriteStock(StockRequestDTO dto) {
        User user = getAuthenticatedUser();
        String ticker = dto.ticker().toUpperCase().trim();


        if (userStockRepository.existsByUserIdAndTicker(user.getId(), ticker)) {
            throw new RuntimeException("Ação já está nos favoritos.");
        }


        try {
            String url = yahooFinanceApiUrl + ticker;
            YahooResponseDTO yahooData = restTemplate.getForObject(url, YahooResponseDTO.class);


            if (yahooData == null || yahooData.chart() == null || yahooData.chart().result() == null || yahooData.chart().result().isEmpty()) {
                throw new RuntimeException("Ticker inválido ou não encontrado no mercado financeiro.");
            }
        } catch (Exception e) {
            throw new RuntimeException("Erro ao validar o ticker: " + ticker + ". Verifique se o código está correto.");
        }


        UserStock stock = UserStock.builder()
                .ticker(ticker)
                .user(user)
                .build();

        userStockRepository.save(stock);
    }

    @Transactional
    public void removeFavoriteStock(String ticker) {
        User user = getAuthenticatedUser();
        userStockRepository.deleteByUserIdAndTicker(user.getId(), ticker.toUpperCase().trim());
    }

    public List<StockResponseDTO> getMyStocksPortfolio() {
        User user = getAuthenticatedUser();
        List<UserStock> myStocks = userStockRepository.findAllByUserId(user.getId());
        List<StockResponseDTO> portfolio = new ArrayList<>();

        for (UserStock stock : myStocks) {
            try {
                String url = yahooFinanceApiUrl + stock.getTicker();
                YahooResponseDTO yahooData = restTemplate.getForObject(url, YahooResponseDTO.class);

                if (yahooData != null && yahooData.chart() != null && yahooData.chart().result() != null && !yahooData.chart().result().isEmpty()) {
                    var meta = yahooData.chart().result().get(0).meta();

                    BigDecimal currentPrice = meta.regularMarketPrice();
                    BigDecimal previousClose = meta.chartPreviousClose();

                    BigDecimal percentageChange = BigDecimal.ZERO;
                    if (previousClose != null && previousClose.compareTo(BigDecimal.ZERO) > 0) {
                        percentageChange = currentPrice.subtract(previousClose)
                                .divide(previousClose, 4, RoundingMode.HALF_UP)
                                .multiply(BigDecimal.valueOf(100))
                                .setScale(2, RoundingMode.HALF_UP);
                    }

                    portfolio.add(new StockResponseDTO(stock.getTicker(), currentPrice, percentageChange, meta.currency()));
                } else {
                    portfolio.add(new StockResponseDTO(stock.getTicker(), BigDecimal.ZERO, BigDecimal.ZERO, "INVALID"));
                }

            } catch (Exception e) {
                portfolio.add(new StockResponseDTO(stock.getTicker(), BigDecimal.ZERO, BigDecimal.ZERO, "ERR"));
            }
        }
        return portfolio;
    }

    @Value("${api.yahoo.finance.search.url:https://query2.finance.yahoo.com/v1/finance/search?q=}")
    private String yahooFinanceSearchUrl;


    public List<StockSuggestionDTO> searchStocks(String query) {
        if (query == null || query.trim().length() < 2) {
            return new ArrayList<>();
        }

        try {
            String url = yahooFinanceSearchUrl + query.trim() + "&quotesCount=6";
            YahooSearchResponseDTO searchData = restTemplate.getForObject(url, YahooSearchResponseDTO.class);

            if (searchData != null && searchData.quotes() != null) {
                return searchData.quotes().stream()
                        .filter(q -> q.symbol() != null && q.shortname() != null)
                        .map(q -> new StockSuggestionDTO(q.symbol(), q.shortname()))
                        .toList();
            }
        } catch (Exception e) {

        }
        return new ArrayList<>();
    }
}