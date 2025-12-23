import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

export default function About() {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.heroSection}>
        <Text style={styles.header}>About FormBuilder</Text>
        <Text style={styles.subtitle}>
          Your flexible solution for custom data collection
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>What We Do</Text>
        <Text style={styles.bodyText}>
          FormBuilder is a powerful mobile application that enables you to
          create custom forms, collect data, and visualize your information—all
          in one place. Whether youre conducting field research, managing
          surveys, or tracking inventory, our app adapts to your needs.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Key Features</Text>

        <View style={styles.featureItem}>
          <Text style={styles.featureBullet}>📝</Text>
          <View style={styles.featureContent}>
            <Text style={styles.featureTitle}>Custom Form Creation</Text>
            <Text style={styles.featureText}>
              Build forms with multiple field types including text, dropdowns,
              location capture, and image uploads
            </Text>
          </View>
        </View>

        <View style={styles.featureItem}>
          <Text style={styles.featureBullet}>📊</Text>
          <View style={styles.featureContent}>
            <Text style={styles.featureTitle}>Advanced Filtering</Text>
            <Text style={styles.featureText}>
              Filter and search your records with custom criteria using multiple
              operators and logic combinations
            </Text>
          </View>
        </View>

        <View style={styles.featureItem}>
          <Text style={styles.featureBullet}>🗺️</Text>
          <View style={styles.featureContent}>
            <Text style={styles.featureTitle}>Map Visualization</Text>
            <Text style={styles.featureText}>
              View location-based records on an interactive map with detailed
              marker information
            </Text>
          </View>
        </View>
      </View>
      <View style={styles.footerSection}>
        <Text style={styles.footerText}>
          Built for COMP2140/7240 Web/Mobile Programming
        </Text>
        <Text style={styles.footerSubtext}>The University of Queensland</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
  },
  heroSection: {
    paddingTop: 60,
    paddingBottom: 40,
    paddingHorizontal: 24,
    backgroundColor: "#CF2F61",
    alignItems: "center",
  },
  header: {
    fontWeight: "700",
    fontSize: 42,
    color: "#FFFFFF",
    marginBottom: 12,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 18,
    color: "#FFFFFF",
    textAlign: "center",
    opacity: 0.95,
  },
  section: {
    backgroundColor: "#FFFFFF",
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#D46083",
    marginBottom: 16,
  },
  bodyText: {
    fontSize: 16,
    lineHeight: 24,
    color: "#333333",
  },
  featureItem: {
    flexDirection: "row",
    marginBottom: 20,
    alignItems: "flex-start",
  },
  featureBullet: {
    fontSize: 28,
    marginRight: 16,
    marginTop: 2,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#E185A3",
    marginBottom: 4,
  },
  featureText: {
    fontSize: 15,
    lineHeight: 22,
    color: "#555555",
  },
  footerSection: {
    backgroundColor: "#CF2F61",
    padding: 32,
    alignItems: "center",
  },
  footerText: {
    fontSize: 14,
    color: "#FFFFFF",
    textAlign: "center",
    marginBottom: 4,
  },
  footerSubtext: {
    fontSize: 12,
    color: "#FFFFFF",
    opacity: 0.8,
    textAlign: "center",
  },
});
