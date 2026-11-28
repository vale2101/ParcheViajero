import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 8,
    backgroundColor: '#FFF8E9',
    borderBottomWidth: 1,
    borderBottomColor: '#E8D9B8',
  },
  logo: { height: 48, aspectRatio: 1.8 },
  campana: {
    position: 'absolute',
    left: 16,
    zIndex: 2,
  },
  menuButton: {
    position: 'absolute',
    right: 16,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
