import { Copy, Filter, Trash2 } from "lucide-react-native";
import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface Field {
  id: number;
  name: string;
  field_type: string;
  required: boolean;
  is_num: boolean;
}

interface FormRecord {
  id: number;
  values: { [key: string]: any };
}

interface FilterCriteria {
  id: number;
  fieldName: string;
  operator: string;
  value: string;
  logic: "AND" | "OR";
}

interface RecordsProps {
  loadingRecords: boolean;
  records: FormRecord[];
  fields: Field[];
  filteredRecords: FormRecord[];
  filterCriteria: FilterCriteria[];
  renderFieldValue: (
    fieldName: string,
    value: any,
    fieldType: string
  ) => React.ReactElement;
  deleteRecord: (id: number) => void;
  copyRecord: (id: number) => void;
  setShowFilterBuilder: (value: boolean) => void;
  clearFilters: () => void;
}

export default function Records({
  loadingRecords,
  records,
  fields,
  filteredRecords,
  filterCriteria,
  renderFieldValue,
  deleteRecord,
  copyRecord,
  setShowFilterBuilder,
  clearFilters,
}: RecordsProps) {
  if (loadingRecords) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.loadingText}>Loading responses...</Text>
      </View>
    );
  }

  if (records.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.noDataText}>No responses yet</Text>
        <Text style={styles.noDataSubtext}>
          Once users submit their responses, they’ll appear here.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.recordsContainer}>
      {/* --- Filter Bar --- */}
      <View style={styles.filterBar}>
        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => setShowFilterBuilder(true)}
        >
          <Filter size={20} color="#fff" />
          <Text style={styles.filterButtonText}>Filter</Text>
        </TouchableOpacity>

        {filterCriteria.length > 0 && (
          <TouchableOpacity
            style={styles.clearFilterButton}
            onPress={clearFilters}
          >
            <Text style={styles.clearFilterText}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* --- Active Filters as Chips --- */}
      {filterCriteria.length > 0 && (
        <View style={styles.filterChips}>
          {filterCriteria.map((c) => (
            <View key={c.id} style={styles.chip}>
              <Text style={styles.chipText}>
                {c.fieldName} {c.operator} {c.value}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* --- Records Display --- */}
      {filteredRecords.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.noDataText}>No records found</Text>
          <Text style={styles.noDataSubtext}>
            {filterCriteria.length > 0
              ? "Try adjusting your filter criteria."
              : "Submit data to view records here."}
          </Text>
        </View>
      ) : (
        filteredRecords.map((record, index) => (
          <View key={record.id} style={styles.recordCard}>
            <View style={styles.recordHeader}>
              <Text style={styles.recordTitle}>
                Response #{records.length - index}
              </Text>
              <View style={{ flexDirection: "row" }}>
                <TouchableOpacity
                  onPress={() => copyRecord(record.id)}
                  style={{ padding: 4, marginRight: 6 }}
                >
                  <Copy size={20} color="#4CAF50" />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => deleteRecord(record.id)}
                  style={{ padding: 4 }}
                >
                  <Trash2 size={20} color="#d9534f" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.recordDivider} />

            {fields.map((field) => (
              <View key={field.id} style={styles.recordFieldContainer}>
                <Text style={styles.recordFieldLabel}>
                  {field.name}
                  {field.required && <Text style={styles.required}> *</Text>}
                </Text>
                {renderFieldValue(
                  field.name,
                  record.values[field.name],
                  field.field_type
                )}
              </View>
            ))}
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  recordsContainer: {
    flex: 1,
    padding: 12,
  },

  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },

  loadingText: {
    fontSize: 16,
    textAlign: "center",
    color: "#888",
  },

  noDataText: {
    fontSize: 20,
    fontWeight: "700",
    color: "#CF2F61",
    marginBottom: 10,
  },

  noDataSubtext: {
    fontSize: 15,
    color: "#777",
    textAlign: "center",
  },

  // --- Filter Bar ---
  filterBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 10,
    alignItems: "center",
  },
  filterButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#CF2F61",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  filterButtonText: {
    color: "#fff",
    fontWeight: "600",
    marginLeft: 6,
    fontSize: 15,
  },
  clearFilterButton: {
    borderWidth: 1,
    borderColor: "#CF2F61",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  clearFilterText: { color: "#CF2F61", fontWeight: "600", fontSize: 14 },

  // --- Filter Chips ---
  filterChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 10,
  },
  chip: {
    backgroundColor: "#FFF5F8",
    borderRadius: 50,
    borderWidth: 1,
    borderColor: "#CF2F61",
    paddingVertical: 6,
    paddingHorizontal: 12,
    margin: 4,
  },
  chipText: { color: "#CF2F61", fontWeight: "500", fontSize: 13 },

  // --- Record Cards ---
  recordCard: {
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 10,
    marginVertical: 8,
    elevation: 2,
  },
  recordHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  recordTitle: { fontWeight: "700", fontSize: 16 },
  recordDivider: { height: 1, backgroundColor: "#ddd", marginVertical: 6 },
  recordFieldContainer: { marginVertical: 4, marginBottom: 15 },
  recordFieldLabel: { fontWeight: "700", fontSize: 14, color: "#333" },
  required: { color: "#d9534f" },
});
