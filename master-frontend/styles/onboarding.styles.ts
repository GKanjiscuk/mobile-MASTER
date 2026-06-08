import { StyleSheet } from 'react-native';

export const getStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  progressContainer: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 8,
  },
  progressTrack: {
    height: 6,
    flex: 1,
    borderRadius: 3,
  },
  progressActive: {
    backgroundColor: colors.primary,
  },
  progressInactive: {
    backgroundColor: colors.border,
  },
  keyboardAvoiding: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  stepContainer: {
    flex: 1,
    paddingTop: 32,
  },
  step2Container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingTop: 32,
  },
  headerBox: {
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.textMain,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textMuted,
    lineHeight: 20,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    paddingHorizontal: 24,
    paddingVertical: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  currencySymbol: {
    color: colors.textMuted,
    fontSize: 20,
    fontWeight: 'bold',
    marginRight: 8,
  },
  input: {
    flex: 1,
    color: colors.textMain,
    fontSize: 24,
    fontWeight: 'bold',
  },
  button: {
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  buttonActive: {
    backgroundColor: colors.primary,
  },
  buttonDisabled: {
    backgroundColor: colors.primary + '80',
    shadowOpacity: 0,
    elevation: 0,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  buttonMarginTop: {
    marginTop: 32,
  },

  // Step 2 Styles
  step2Header: {
    flexDirection: 'row',
    marginBottom: 32,
    alignItems: 'flex-start',
    gap: 8,
  },
  backButton: {
    height: 40,
    width: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  step2Title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.textMain,
    letterSpacing: -0.5,
    marginBottom: 8,
    flexShrink: 1,
  },
  goalsList: {
    gap: 12,
  },
  goalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 2,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  goalCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + '1A',
  },
  goalCardUnselected: {
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  goalIconBox: {
    height: 48,
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    borderWidth: 1,
    backgroundColor: colors.background,
  },
  goalIconBoxSelected: {
    borderColor: colors.primary,
  },
  goalIconBoxUnselected: {
    borderColor: colors.border,
  },
  goalTextContent: {
    marginLeft: 16,
    flex: 1,
  },
  goalTitleSelected: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.primary,
  },
  goalTitleUnselected: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.textMain,
  },
  goalDesc: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  step2Footer: {
    marginTop: 32,
  },
});