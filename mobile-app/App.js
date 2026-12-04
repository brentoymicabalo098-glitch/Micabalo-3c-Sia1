import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import WebsiteScreen from './websitescreen';

const colors = {
  paper: '#F5F1E8',
  ink: '#26332E',
  olive: '#78826B',
  sand: '#B59A71',
  line: '#D8D0C0',
  muted: '#68716B',
  white: '#FFFEFA',
  paleGreen: '#E1E8D8',
  paleClay: '#F1DDD5',
};

const requests = [
  {
    title: 'Community Health Week',
    status: 'In progress',
    due: 'Due Dec 3',
    tone: 'green',
    description: 'Design request for community event materials.',
  },
  {
    title: 'Volunteer welcome kit',
    status: 'Needs your review',
    due: 'Due Dec 8',
    tone: 'clay',
    description: 'Review the latest volunteer welcome materials.',
  },
];

const resources = [
  {
    title: 'Posters and flyers',
    detail: 'Sizes, print tips, and examples',
  },
  {
    title: 'Social media',
    detail: 'Image dimensions and writing guidance',
  },
  {
    title: 'Events and campaigns',
    detail: 'Checklists and event materials',
  },
];

const tabs = ['Overview', 'My requests', 'Resource library'];

function NativePreview() {
  const [signedIn, setSignedIn] = useState(false);
  const [email, setEmail] = useState('planning@example.test');
  const [password, setPassword] = useState('Demo123!');
  const [activeTab, setActiveTab] = useState('Overview');
  const [statusFilter, setStatusFilter] = useState('All');

  const { width } = useWindowDimensions();
  const compact = width < 390;

  function signIn() {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing information', 'Enter your email and password.');
      return;
    }

    // This is a local preview sign-in. It does not authenticate with the API.
    setSignedIn(true);
  }

  function showRequest(request) {
    Alert.alert(request.title, request.description);
  }

  function newRequest() {
    Alert.alert('New request', 'The request form will appear here.');
  }

  function pageHeading(eyebrow, title, subtitle) {
    return (
      <View style={styles.heading}>
        <Text style={styles.eyebrow}>{eyebrow}</Text>
        <Text style={[styles.title, compact && styles.titleCompact]}>
          {title}
        </Text>
        {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
    );
  }

  function requestCard(request) {
    const statusStyle =
      request.tone === 'green' ? styles.greenStatus : styles.clayStatus;

    return (
      <Pressable
        key={request.title}
        accessibilityRole="button"
        onPress={() => showRequest(request)}
        style={({ pressed }) => [
          styles.requestCard,
          compact && styles.requestCardCompact,
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.requestCopy}>
          <Text style={styles.requestTitle}>{request.title}</Text>
          <Text style={styles.requestDue}>{request.due}</Text>
        </View>

        <View
          style={[
            styles.status,
            statusStyle,
            compact && styles.compactStatus,
          ]}
        >
          <Text style={styles.statusText}>{request.status}</Text>
        </View>
      </Pressable>
    );
  }

  function renderOverview() {
    return (
      <>
        {pageHeading(
          'YOUR DESIGN WORKSPACE',
          'Good morning, Mara.',
          'INFORMATION OFFICE'
        )}

        <Pressable
          accessibilityRole="button"
          onPress={newRequest}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
          <Text style={styles.buttonText}>＋  New request</Text>
        </Pressable>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>REQUEST QUEUE</Text>
          <Text style={styles.count}>02</Text>
        </View>

        <View style={styles.queueCard}>
          {requests.map((request, index) => (
            <View key={request.title}>
              {requestCard(request)}
              {index < requests.length - 1 && <View style={styles.divider} />}
            </View>
          ))}
        </View>

        <View style={styles.guideCard}>
          <Text style={styles.sectionTitle}>REQUEST GUIDE</Text>
          <Text style={styles.guideText}>
            Need a design? Submit a request for posters, boards, social media,
            and other Information Office materials.
          </Text>

          <Pressable
            accessibilityRole="button"
            onPress={() =>
              Alert.alert('Request guide', 'The full guide will appear here.')
            }
            style={({ pressed }) => [
              styles.guideLink,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.guideLinkText}>VIEW THE FULL GUIDE</Text>
            <Text style={styles.arrow}>→</Text>
          </Pressable>
        </View>

        <Text style={styles.footer}>
          Thoughtful design, made together.
        </Text>
      </>
    );
  }

  function renderMyRequests() {
    const visibleRequests =
      statusFilter === 'In progress'
        ? requests.filter((request) => request.status === 'In progress')
        : statusFilter === 'Needs review'
          ? requests.filter(
              (request) => request.status === 'Needs your review'
            )
          : requests;

    return (
      <>
        {pageHeading(
          'YOUR DESIGN WORKSPACE',
          'My requests',
          'Track your requests and their progress.'
        )}

        <Pressable
          accessibilityRole="button"
          onPress={newRequest}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
          <Text style={styles.buttonText}>＋  New request</Text>
        </Pressable>

        <View style={styles.filterRow}>
          {['All', 'In progress', 'Needs review'].map((filter) => {
            const selected = statusFilter === filter;

            return (
              <Pressable
                key={filter}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setStatusFilter(filter)}
                style={[
                  styles.filterChip,
                  selected && styles.filterChipSelected,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    selected && styles.filterTextSelected,
                  ]}
                >
                  {filter}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.cardList}>
          {visibleRequests.length > 0 ? (
            visibleRequests.map(requestCard)
          ) : (
            <Text style={styles.emptyState}>
              No requests match this filter.
            </Text>
          )}
        </View>
      </>
    );
  }

  function renderResourceLibrary() {
    return (
      <>
        {pageHeading(
          'INFORMATION OFFICE',
          'Resource library',
          'Guides to help prepare your design request.'
        )}

        <View style={styles.cardList}>
          {resources.map((resource) => (
            <Pressable
              key={resource.title}
              accessibilityRole="button"
              onPress={() => Alert.alert(resource.title, resource.detail)}
              style={({ pressed }) => [
                styles.resourceCard,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.resourceHeader}>
                <Text style={styles.resourceTitle}>{resource.title}</Text>
                <Text style={styles.resourceArrow}>→</Text>
              </View>
              <Text style={styles.resourceDetail}>{resource.detail}</Text>
              <Text style={styles.resourceLink}>OPEN GUIDE</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.guideCard}>
          <Text style={styles.sectionTitle}>NEED A HAND?</Text>
          <Text style={styles.guideText}>
            Contact the Information Office if you need help preparing your
            request.
          </Text>
        </View>
      </>
    );
  }

  function renderActiveScreen() {
    if (activeTab === 'My requests') {
      return renderMyRequests();
    }

    if (activeTab === 'Resource library') {
      return renderResourceLibrary();
    }

    return renderOverview();
  }

  if (!signedIn) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.paper} />

        <ScrollView
          contentContainerStyle={styles.loginScroll}
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={[
              styles.loginPanel,
              { paddingHorizontal: compact ? 22 : 30 },
            ]}
          >
            <Text style={styles.brand}>disenyo desk</Text>
            <Text style={styles.brandCaption}>INFORMATION OFFICE</Text>

            <View style={styles.loginDivider} />

            <Text style={styles.eyebrow}>YOUR DESIGN WORKSPACE</Text>
            <Text style={[styles.title, compact && styles.titleCompact]}>
              Welcome back.
            </Text>
            <Text style={styles.subtitle}>
              Sign in with your Information Office demo account to continue.
            </Text>

            <Text style={styles.loginLabel}>Email address</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={colors.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.loginInput}
            />

            <Text style={styles.loginLabel}>Password</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
              placeholderTextColor={colors.muted}
              secureTextEntry
              style={styles.loginInput}
            />

            <Pressable
              accessibilityRole="button"
              onPress={signIn}
              style={({ pressed }) => [
                styles.button,
                styles.loginButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.buttonText}>Sign in</Text>
            </Pressable>

            <Text style={styles.loginHint}>
              Expo preview only. This sign-in screen is not connected to the
              PHP API.
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.paper} />

      <View style={styles.screen}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[
              styles.content,
              { paddingHorizontal: compact ? 18 : 24 },
            ]}
          >
            <View style={styles.topBar}>
              <View>
                <Text style={styles.brand}>disenyo desk</Text>
                <Text style={styles.brandCaption}>INFORMATION OFFICE</Text>
              </View>

              <View style={styles.avatar}>
                <Text style={styles.avatarText}>M</Text>
              </View>
            </View>

            {renderActiveScreen()}
          </View>
        </ScrollView>

        <View style={styles.bottomNav}>
          {tabs.map((tab) => {
            const selected = activeTab === tab;

            return (
              <Pressable
                key={tab}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setActiveTab(tab)}
                style={styles.navItem}
              >
                <View
                  style={[
                    styles.navMark,
                    selected && styles.navMarkActive,
                  ]}
                />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  style={[
                    styles.navText,
                    selected && styles.navTextActive,
                  ]}
                >
                  {tab}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  screen: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  scrollContent: {
    paddingTop: 16,
    paddingBottom: 20,
  },
  content: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  loginScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 28,
  },
  loginPanel: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  loginDivider: {
    height: 1,
    backgroundColor: colors.line,
    marginTop: 28,
    marginBottom: 28,
  },
  loginLabel: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 6,
  },
  loginInput: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    color: colors.ink,
    fontSize: 15,
  },
  loginButton: {
    alignSelf: 'stretch',
    alignItems: 'center',
    marginTop: 22,
  },
  loginHint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 14,
  },
  topBar: {
    minHeight: 68,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    paddingBottom: 14,
    marginBottom: 26,
  },
  brand: {
    color: colors.ink,
    fontFamily: 'serif',
    fontSize: 25,
    fontWeight: '700',
  },
  brandCaption: {
    color: colors.ink,
    fontSize: 9,
    letterSpacing: 2.2,
    marginTop: 3,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.olive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.white,
    fontSize: 19,
  },
  heading: {
    marginBottom: 8,
  },
  eyebrow: {
    color: colors.olive,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
  },
  title: {
    color: colors.ink,
    fontFamily: 'serif',
    fontSize: 38,
    lineHeight: 45,
    marginTop: 10,
  },
  titleCompact: {
    fontSize: 32,
    lineHeight: 38,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
  },
  button: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    backgroundColor: colors.ink,
    paddingHorizontal: 18,
    paddingVertical: 14,
    minHeight: 48,
    marginTop: 14,
    marginBottom: 28,
  },
  buttonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.75,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
  },
  count: {
    color: colors.muted,
    fontSize: 13,
  },
  queueCard: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
  },
  cardList: {
    gap: 10,
  },
  requestCard: {
    minHeight: 78,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  requestCardCompact: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  requestCopy: {
    flex: 1,
    minWidth: 0,
  },
  requestTitle: {
    color: colors.ink,
    fontFamily: 'serif',
    fontSize: 18,
    flexShrink: 1,
  },
  requestDue: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 5,
  },
  status: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    maxWidth: 150,
  },
  compactStatus: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  greenStatus: {
    backgroundColor: colors.paleGreen,
  },
  clayStatus: {
    backgroundColor: colors.paleClay,
  },
  statusText: {
    color: colors.ink,
    fontSize: 11,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: colors.line,
  },
  guideCard: {
    borderWidth: 1,
    borderColor: colors.sand,
    padding: 16,
    marginTop: 24,
    backgroundColor: '#F8F5ED',
  },
  guideText: {
    color: colors.ink,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 12,
  },
  guideLink: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    minHeight: 44,
    marginTop: 10,
  },
  guideLinkText: {
    color: colors.ink,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  arrow: {
    color: colors.ink,
    fontSize: 18,
    marginLeft: 9,
  },
  footer: {
    color: colors.muted,
    fontFamily: 'serif',
    fontSize: 15,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 28,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  filterChip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  filterChipSelected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  filterText: {
    color: colors.ink,
    fontSize: 12,
  },
  filterTextSelected: {
    color: colors.white,
    fontWeight: '600',
  },
  emptyState: {
    color: colors.muted,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
    fontSize: 14,
  },
  resourceCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
  },
  resourceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  resourceTitle: {
    color: colors.ink,
    fontFamily: 'serif',
    fontSize: 20,
    flex: 1,
    flexShrink: 1,
  },
  resourceArrow: {
    color: colors.olive,
    fontSize: 22,
  },
  resourceDetail: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
  },
  resourceLink: {
    color: colors.ink,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: 14,
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: colors.ink,
    paddingHorizontal: 6,
    paddingTop: 10,
    paddingBottom: 8,
    minHeight: 64,
  },
  navItem: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    paddingVertical: 5,
  },
  navMark: {
    width: 18,
    height: 2,
    backgroundColor: '#728078',
    marginBottom: 6,
  },
  navMarkActive: {
    height: 3,
    backgroundColor: '#E9E1D0',
  },
  navText: {
    color: '#D1D5D0',
    fontSize: 10,
    textAlign: 'center',
    flexShrink: 1,
  },
  navTextActive: {
    color: colors.white,
    fontWeight: '700',
  },
});

// Expo Go opens the responsive web app, including its login and demo accounts.
// Change this to false to open the old native preview above instead.
const SHOW_WEB_VERSION = true;

export default function App() {
  return SHOW_WEB_VERSION ? <WebsiteScreen /> : <NativePreview />;
}