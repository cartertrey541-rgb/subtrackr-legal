import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { initSentry } from './src/lib/sentry';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { StoreProvider, useStore } from './src/lib/store';
import Dashboard from './src/screens/Dashboard';
import SubList from './src/screens/SubList';
import AddEdit from './src/screens/AddEdit';
import Insights from './src/screens/Insights';
import Settings from './src/screens/Settings';
import Onboarding from './src/screens/Onboarding';
import Paywall from './src/screens/Paywall';
import AppLock from './src/screens/AppLock';
import { colors } from './src/components/ui';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function SubsStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
      }}
    >
      <Stack.Screen name="List" component={SubList} options={{ title: 'Subscriptions' }} />
      <Stack.Screen name="AddEdit" component={AddEdit} options={{ title: 'Subscription' }} />
    </Stack.Navigator>
  );
}

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.bg,
    card: colors.bg,
    text: colors.text,
    border: colors.border,
    primary: colors.accent,
  },
};

const RootStack = createNativeStackNavigator();

function Root() {
  const { ready, settings } = useStore();
  if (!ready) return null;
  if (!settings.onboardedAt) return <Onboarding />;
  return (
    <AppLock enabled={!!settings.appLockEnabled}>
      <NavigationContainer theme={navTheme}>
        <RootStack.Navigator screenOptions={{ headerShown: false }}>
          <RootStack.Screen name="Main" component={Tabs} />
          <RootStack.Screen
            name="Paywall"
            component={Paywall}
            options={{ presentation: 'modal', headerShown: true, title: 'Premium' }}
          />
        </RootStack.Navigator>
      </NavigationContainer>
    </AppLock>
  );
}

function Tabs() {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 10);
  return (
    <Tab.Navigator
          screenOptions={({ route }) => ({
            headerStyle: { backgroundColor: colors.bg },
            headerTintColor: colors.text,
            tabBarStyle: {
              backgroundColor: colors.card,
              borderTopColor: colors.border,
              height: 60 + bottomPad,
              paddingTop: 6,
              paddingBottom: bottomPad,
            },
            tabBarActiveTintColor: colors.accent,
            tabBarInactiveTintColor: colors.dim,
            tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
            tabBarIcon: ({ color, size }) => {
              const map = {
                Dashboard: 'home',
                Subscriptions: 'list',
                Insights: 'sparkles',
                Settings: 'settings-outline',
              };
              return <Ionicons name={map[route.name]} size={size ?? 22} color={color} />;
            },
          })}
        >
      <Tab.Screen name="Dashboard" component={Dashboard} />
      <Tab.Screen name="Subscriptions" component={SubsStack} options={{ headerShown: false }} />
      <Tab.Screen name="Insights" component={Insights} />
      <Tab.Screen name="Settings" component={Settings} />
    </Tab.Navigator>
  );
}

export default function App() {
  useEffect(() => { initSentry(); }, []);
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="light" />
        <Root />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
