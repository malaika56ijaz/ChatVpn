import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  FlatList,
  Image,
} from "react-native";
import { BlurView } from "expo-blur";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";

const servers = [
  {
    id: "1",
    country: "United States",
    ping: "18ms",
    speed: "1 Gbps",
    flag: "https://flagcdn.com/w80/us.png",
  },
  {
    id: "2",
    country: "Germany",
    ping: "24ms",
    speed: "800 Mbps",
    flag: "https://flagcdn.com/w80/de.png",
  },
  {
    id: "3",
    country: "Singapore",
    ping: "112ms",
    speed: "1 Gbps",
    flag: "https://flagcdn.com/w80/sg.png",
  },
  {
    id: "4",
    country: "Japan",
    ping: "145ms",
    speed: "1 Gbps",
    flag: "https://flagcdn.com/w80/jp.png",
  },
];

export default function VPNScreen() {
  const [selectedTab, setSelectedTab] =
    useState("Recommended");

  const renderServer = ({ item }: any) => (
    <TouchableOpacity style={styles.serverCard}>
      <View style={styles.serverLeft}>
        <Image
          source={{ uri: item.flag }}
          style={styles.flag}
        />

        <View>
          <Text style={styles.country}>
            {item.country}
          </Text>

          <Text style={styles.info}>
            {item.ping} • {item.speed}
          </Text>
        </View>
      </View>

      <Ionicons
        name="star-outline"
        size={22}
        color="#888"
      />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <Ionicons
            name="shield"
            size={28}
            color="#007A8C"
          />

          <Text style={styles.logo}>
            ChatVPN
          </Text>
        </View>

        <TouchableOpacity>
          <Ionicons
            name="time-outline"
            size={26}
            color="#666"
          />
        </TouchableOpacity>
      </View>

      <FlatList
        showsVerticalScrollIndicator={false}
        data={servers}
        keyExtractor={(item) => item.id}
        renderItem={renderServer}
        ListHeaderComponent={
          <>
            {/* Search */}
            <View style={styles.searchBox}>
              <Ionicons
                name="search"
                size={20}
                color="#999"
              />

              <TextInput
                placeholder="Search country..."
                style={styles.input}
              />
            </View>

            {/* Filters */}
            <View style={styles.tabs}>
              {[
                "Recommended",
                "Fastest",
                "Premium",
              ].map((item) => (
                <TouchableOpacity
                  key={item}
                  onPress={() =>
                    setSelectedTab(item)
                  }
                  style={[
                    styles.tab,
                    selectedTab === item &&
                      styles.activeTab,
                  ]}
                >
                  <Text
                    style={[
                      styles.tabText,
                      selectedTab === item && {
                        color: "#fff",
                      },
                    ]}
                  >
                    {item}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Quick Connect */}
            <TouchableOpacity
              style={styles.quickCard}
            >
              <View>
                <Text style={styles.quickTitle}>
                  Smart Connection
                </Text>

                <Text style={styles.quickSub}>
                  Connect to fastest server
                </Text>
              </View>

              <BlurView
                intensity={40}
                style={styles.speedBox}
              >
                <MaterialIcons
                  name="speed"
                  size={32}
                  color="#fff"
                />
              </BlurView>
            </TouchableOpacity>

            <Text style={styles.sectionTitle}>
              Global Servers
            </Text>
          </>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 16,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    marginBottom: 20,
  },

  logoRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  logo: {
    fontSize: 28,
    fontWeight: "800",
    color: "#007A8C",
    marginLeft: 8,
  },

  searchBox: {
    height: 55,
    backgroundColor: "#fff",
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
  },

  input: {
    flex: 1,
    marginLeft: 10,
    fontSize: 16,
  },

  tabs: {
    flexDirection: "row",
    marginTop: 20,
  },

  tab: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 30,
    backgroundColor: "#fff",
    marginRight: 10,
  },

  activeTab: {
    backgroundColor: "#007A8C",
  },

  tabText: {
    color: "#666",
    fontWeight: "600",
  },

  quickCard: {
    backgroundColor: "#007A8C",
    borderRadius: 28,
    padding: 25,
    marginTop: 25,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  quickTitle: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "700",
  },

  quickSub: {
    color: "#D7FFFF",
    marginTop: 5,
  },

  speedBox: {
    width: 70,
    height: 70,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },

  sectionTitle: {
    marginTop: 30,
    marginBottom: 15,
    fontSize: 22,
    fontWeight: "700",
  },

  serverCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 18,
    marginBottom: 15,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  serverLeft: {
    flexDirection: "row",
    alignItems: "center",
  },

  flag: {
    width: 50,
    height: 50,
    borderRadius: 12,
    marginRight: 15,
  },

  country: {
    fontSize: 17,
    fontWeight: "700",
  },

  info: {
    color: "#777",
    marginTop: 4,
  },
});