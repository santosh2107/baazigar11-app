import React from 'react';
import { Alert, Linking } from 'react-native';
import { act } from 'react-test-renderer';
import { close, field, open, tap, text, type } from '../jest/screen';
import { fetchProfile, logout } from '../src/api/auth';
import { deleteAccount, fetchMyPoints, updateName } from '../src/api/profile';
import { EditNameScreen } from '../src/screens/EditNameScreen';
import { HelpSupportScreen } from '../src/screens/HelpSupportScreen';
import { LegalScreen } from '../src/screens/LegalScreen';
import { ProfileScreen } from '../src/screens/ProfileScreen';
import { useAuthStore } from '../src/store/authStore';
import { checkName } from '../src/utils/name';

jest.mock('../src/api/auth');
jest.mock('../src/api/profile');
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (effect: () => void) => require('react').useEffect(effect, [effect]),
}));

const profile = { id: 7, mobileNumber: '9000000007', fullName: 'Asha', roles: ['Player'] };
const navigation = { navigate: jest.fn(), goBack: jest.fn() };
const signIn = () => useAuthStore.setState({ accessToken: 'a', refreshToken: 'r', profile });
const props = (params?: object) => ({ navigation, route: { params } } as any);
let opened = false;
const show = (element: React.ReactElement) => {
  opened = true;
  return open(element);
};

beforeEach(() => {
  jest.clearAllMocks();
  signIn();
  (fetchMyPoints as jest.Mock).mockResolvedValue({ fantasyPoints: 160.5, predictionPoints: 30, totalPoints: 190.5 });
  (fetchProfile as jest.Mock).mockResolvedValue(profile);
});
afterEach(async () => {
  if (opened) await close();
  opened = false;
  jest.restoreAllMocks();
});

describe('name rule, the same as the server', () => {
  it.each([
    ['  Asha   Rao ', 'Asha Rao'],
    ['आशा', 'आशा'],
    ['Al', 'Al'],
    ['a'.repeat(50), 'a'.repeat(50)],
  ])('accepts %j as %j', (raw, name) => expect(checkName(raw)).toEqual({ name }));

  it.each([
    ['', 'Enter your name.'],
    ['    ', 'Enter your name.'],
    [' A ', 'Your name must have 2 to 50 characters.'],
    ['a'.repeat(51), 'Your name must have 2 to 50 characters.'],
    ['As\u0001ha', "Your name has a character that can't be used."],
  ])('refuses %j', (raw, error) => expect(checkName(raw)).toEqual({ error }));
});

describe('profile', () => {
  it('shows the name, number and total points', async () => {
    await show(<ProfileScreen {...props()} />);
    expect(text()).toContain('Asha');
    expect(text()).toContain('+91 9000000007');
    expect(text()).toContain('190.5');
    expect(text()).toContain('🏏 Fantasy 160.5');
    expect(text()).toContain('🎯 Predictions 30');
  });

  it('takes the name from the server, as it may have been changed on another phone', async () => {
    (fetchProfile as jest.Mock).mockResolvedValue({ ...profile, fullName: 'Asha Rao' });
    await show(<ProfileScreen {...props()} />);
    expect(text()).toContain('Asha Rao');
    expect(useAuthStore.getState().profile?.fullName).toBe('Asha Rao');
  });

  it('keeps the saved name when the server profile does not load, or is for another account', async () => {
    (fetchProfile as jest.Mock).mockRejectedValueOnce(new Error('offline'));
    await show(<ProfileScreen {...props()} />);
    expect(text()).toContain('190.5');
    expect(useAuthStore.getState().profile?.fullName).toBe('Asha');
    await close();
    (fetchProfile as jest.Mock).mockResolvedValue({ ...profile, id: 8, fullName: 'Someone Else' });
    await show(<ProfileScreen {...props()} />);
    expect(useAuthStore.getState().profile?.fullName).toBe('Asha');
  });

  it('says when the points could not load, and tries again on a tap', async () => {
    (fetchMyPoints as jest.Mock).mockRejectedValueOnce(new Error('offline'));
    await show(<ProfileScreen {...props()} />);
    expect(text()).toContain("Couldn't load your points. Tap to try again.");
    await tap("Couldn't load your points. Tap to try again.");
    expect(text()).toContain('190.5');
  });

  it('opens edit name, help, terms and privacy', async () => {
    await show(<ProfileScreen {...props()} />);
    await tap('✏️ Edit name');
    await tap('Help & Support');
    await tap('Terms of Use');
    await tap('Privacy Policy');
    expect(navigation.navigate.mock.calls).toEqual([
      ['EditName'],
      ['HelpSupport'],
      ['Legal', { page: 'terms' }],
      ['Legal', { page: 'privacy' }],
    ]);
  });

  it('logs out', async () => {
    (logout as jest.Mock).mockResolvedValue(undefined);
    await show(<ProfileScreen {...props()} />);
    await tap('Log out');
    expect(logout).toHaveBeenCalledWith('r');
    expect(useAuthStore.getState().accessToken).toBeNull();
  });
});

describe('delete account', () => {
  const alert = () => jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const pressInConfirm = async (spy: jest.SpyInstance, label: string) => {
    const buttons = spy.mock.calls[0][2] as { text: string; onPress?: () => Promise<void> }[];
    await act(async () => buttons.find((b) => b.text === label)?.onPress?.());
  };

  it('asks first, and Cancel keeps the account', async () => {
    const spy = alert();
    await show(<ProfileScreen {...props()} />);
    await tap('Delete account');
    expect(spy.mock.calls[0][0]).toBe('Delete your account?');
    expect(spy.mock.calls[0][1]).toContain("This can't be undone.");
    await pressInConfirm(spy, 'Cancel');
    expect(deleteAccount).not.toHaveBeenCalled();
    expect(useAuthStore.getState().accessToken).toBe('a');
  });

  it('deletes and logs out', async () => {
    const spy = alert();
    (deleteAccount as jest.Mock).mockResolvedValue(undefined);
    await show(<ProfileScreen {...props()} />);
    await tap('Delete account');
    await pressInConfirm(spy, 'Delete');
    expect(deleteAccount).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState()).toMatchObject({ accessToken: null, refreshToken: null, profile: null });
  });

  it('shows the server reason and stays logged in when it is refused', async () => {
    const spy = alert();
    (deleteAccount as jest.Mock).mockRejectedValue({
      response: { data: { message: "Staff accounts can't be deleted in the app." } },
    });
    await show(<ProfileScreen {...props()} />);
    await tap('Delete account');
    await pressInConfirm(spy, 'Delete');
    expect(spy).toHaveBeenLastCalledWith("Couldn't delete your account", "Staff accounts can't be deleted in the app.");
    expect(useAuthStore.getState().accessToken).toBe('a');
    expect(text()).toContain('Delete account');
  });
});

describe('edit name', () => {
  it('starts with the current name', async () => {
    await show(<EditNameScreen {...props()} />);
    expect(field().props.value).toBe('Asha');
  });

  it('refuses a bad name without asking the server', async () => {
    await show(<EditNameScreen {...props()} />);
    await type(' x ');
    await tap('Save');
    expect(text()).toContain('Your name must have 2 to 50 characters.');
    expect(updateName).not.toHaveBeenCalled();
  });

  it('saves the tidied name, keeps it and goes back', async () => {
    (updateName as jest.Mock).mockResolvedValue({ ...profile, fullName: 'Asha Rao', status: 'Active' });
    await show(<EditNameScreen {...props()} />);
    await type('  Asha   Rao ');
    await tap('Save');
    expect(updateName).toHaveBeenCalledWith('Asha Rao');
    expect(useAuthStore.getState().profile?.fullName).toBe('Asha Rao');
    expect(navigation.goBack).toHaveBeenCalled();
  });

  it('shows why the server refused', async () => {
    (updateName as jest.Mock).mockRejectedValue({});
    await show(<EditNameScreen {...props()} />);
    await type('Asha Rao');
    await tap('Save');
    expect(text()).toContain("Couldn't save. Check your internet connection and try again.");
    expect(navigation.goBack).not.toHaveBeenCalled();
    expect(useAuthStore.getState().profile?.fullName).toBe('Asha');
  });
});

describe('help and support', () => {
  it('opens WhatsApp and email', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await show(<HelpSupportScreen />);
    await tap('💬 Chat on WhatsApp');
    await tap('✉️ Email support@baazigar11.dev');
    expect(openURL.mock.calls[0][0]).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);
    expect(openURL.mock.calls[1][0]).toMatch(/^mailto:support@baazigar11\.dev\?subject=/);
  });

  it('points to email when WhatsApp is not installed', async () => {
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no app'));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await show(<HelpSupportScreen />);
    await tap('💬 Chat on WhatsApp');
    expect(alert).toHaveBeenCalledWith("Couldn't open WhatsApp", 'Please email us at support@baazigar11.dev.');
  });
});

describe('terms and privacy', () => {
  it.each([
    ['terms', 'Free to play'],
    ['privacy', 'Deleting your account'],
  ])('shows the %s page', async (page, heading) => {
    await show(<LegalScreen {...props({ page })} />);
    expect(text()).toContain(heading);
    expect(text()).toContain('Draft text.');
  });
});
