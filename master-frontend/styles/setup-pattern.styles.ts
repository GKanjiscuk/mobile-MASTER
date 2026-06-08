import { StyleSheet } from 'react-native';

export const getStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  backButton: {
    margin: 24,
    height: 40,
    width: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  contentWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  headerSection: {
    marginBottom: 40,
    alignItems: 'center',
  },
  iconBox: {
    marginBottom: 24,
    height: 64,
    width: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 32,
    backgroundColor: colors.primary + '1A', // 10% de opacidade
  },
  titleText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.textMain,
    textAlign: 'center',
  },
  subtitleText: {
    marginTop: 8,
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
  },
  redrawButton: {
    marginTop: 40,
    padding: 8, // Aumenta a área de clique para facilitar
  },
  redrawText: {
    fontWeight: 'bold',
    color: colors.primary,
    fontSize: 15,
  },
});