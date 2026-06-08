import { StyleSheet } from 'react-native';

export const getStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-evenly',
    paddingBottom: 32,
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontSize: 38,
    fontWeight: '900',
    letterSpacing: 6,
    color: colors.primary,
  },
  logoSubText: {
    fontSize: 12,
    letterSpacing: 0.5,
    color: colors.textMuted,
  },
  loginBtn: {
    marginTop: 32,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  loginBtnActive: {
    backgroundColor: colors.primary,
  },
  loginBtnDisabled: {
    backgroundColor: colors.primary + '80',
  },
  loginBtnText: {
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    color: '#FFFFFF',
  },
  unlockHeader: {
    alignItems: 'center',
  },
  unlockTitle: {
    marginBottom: 8,
    fontSize: 24,
    fontWeight: 'bold',
    letterSpacing: -0.5,
    color: colors.textMain,
  },
  unlockSub: {
    marginBottom: 40,
    fontSize: 14,
    color: colors.textMuted,
  },
  registerContainer: {
    marginTop: 40,
    alignItems: 'center',
  },
  registerText: {
    color: colors.textMuted,
  },
  registerTextBold: {
    fontWeight: 'bold',
    color: colors.primary,
  },

  // ✅ NOVOS ESTILOS PARA OS BOTÕES ALTERNATIVOS DE LOGIN
  altLoginWrapper: {
    marginTop: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  altLoginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  altLoginText: {
    marginLeft: 8,
    fontWeight: 'bold',
    fontSize: 14,
    color: colors.primary,
  },
  altLoginDivider: {
    width: 1,
    height: 18,
  }
});