import { Plus, Trash2 } from "lucide-react-native";
import React from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import DropdownMenu from "../components/dropdown";

interface Field {
  id: number;
  name: string;
  is_num: boolean;
}

interface FilterCriteria {
  id: number;
  fieldName: string;
  operator: string;
  value: string;
  logic: "AND" | "OR";
}

interface FilterOverlayProps {
  visible: boolean;
  fields: Field[];
  filterCriteria: FilterCriteria[];
  setFilterCriteria: React.Dispatch<React.SetStateAction<FilterCriteria[]>>;
  onClose: () => void;
  onSave: () => void;
}

const NUMERIC_OPERATORS = [
  { label: "Equals", value: "eq" },
  { label: "Greater Than", value: "gt" },
  { label: "Less Than", value: "lt" },
  { label: "Greater or Equal", value: "gte" },
  { label: "Less or Equal", value: "lte" },
];

const STRING_OPERATORS = [
  { label: "Equals", value: "eq" },
  { label: "Contains", value: "contains" },
  { label: "Starts With", value: "startswith" },
];

export default function FilterFunction({
  visible,
  fields,
  filterCriteria,
  setFilterCriteria,
  onClose,
  onSave,
}: FilterOverlayProps) {
  const addCriteria = () => {
    setFilterCriteria([
      ...filterCriteria,
      {
        id: Date.now(),
        fieldName: fields[0]?.name || "",
        operator: "eq",
        value: "",
        logic: "AND",
      },
    ]);
  };

  const removeCriteria = (id: number) => {
    setFilterCriteria(filterCriteria.filter((c) => c.id !== id));
  };

  const updateCriteria = (
    id: number,
    key: keyof FilterCriteria,
    value: any
  ) => {
    setFilterCriteria(
      filterCriteria.map((c) => (c.id === id ? { ...c, [key]: value } : c))
    );
  };

  const getOperatorsForField = (fieldName: string) => {
    const field = fields.find((f) => f.name === fieldName);
    return field?.is_num ? NUMERIC_OPERATORS : STRING_OPERATORS;
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlayContainer}>
        <View style={styles.overlayBox}>
          <View style={styles.header}>
            <Text style={styles.title}>Filter Logic Builder</Text>
            <Text style={styles.subtitle}>
              Create custom filters for your records
            </Text>
          </View>

          <ScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
          >
            {filterCriteria.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>No filters added yet</Text>
                <Text style={styles.emptySubtext}>
                  Click Add Criteria to start building your filter
                </Text>
              </View>
            ) : (
              filterCriteria.map((criteria, index) => (
                <View key={criteria.id} style={styles.criteriaCard}>
                  {/* Logic Selector for 2nd+ criteria */}
                  {index > 0 && (
                    <View style={styles.logicRow}>
                      <Text style={styles.logicLabel}>Logic:</Text>
                      <TouchableOpacity
                        style={[
                          styles.logicButton,
                          criteria.logic === "AND" && styles.logicButtonActive,
                        ]}
                        onPress={() =>
                          updateCriteria(criteria.id, "logic", "AND")
                        }
                      >
                        <Text
                          style={[
                            styles.logicText,
                            criteria.logic === "AND" && styles.logicTextActive,
                          ]}
                        >
                          AND
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.logicButton,
                          criteria.logic === "OR" && styles.logicButtonActive,
                        ]}
                        onPress={() =>
                          updateCriteria(criteria.id, "logic", "OR")
                        }
                      >
                        <Text
                          style={[
                            styles.logicText,
                            criteria.logic === "OR" && styles.logicTextActive,
                          ]}
                        >
                          OR
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {/* Field Selector */}
                  <DropdownMenu
                    dropdownListStyle={{ maxWidth: 250, marginTop: 10 }}
                    label="Field"
                    options={fields.map((f) => f.name)}
                    value={criteria.fieldName}
                    placeholder="Select field"
                    onSelect={(_, value) =>
                      updateCriteria(criteria.id, "fieldName", value)
                    }
                    required
                  />

                  {/* Operator Selector */}
                  <View style={styles.spacer} />
                  <DropdownMenu
                    dropdownListStyle={{ maxWidth: 250, marginTop: 10 }}
                    label="Operator"
                    options={getOperatorsForField(criteria.fieldName).map(
                      (o) => o.label
                    )}
                    value={
                      getOperatorsForField(criteria.fieldName).find(
                        (o) => o.value === criteria.operator
                      )?.label || "Equals"
                    }
                    placeholder="Select operator"
                    onSelect={(idx) => {
                      const operators = getOperatorsForField(
                        criteria.fieldName
                      );
                      const selectedOperator = operators[Number(idx)];
                      updateCriteria(
                        criteria.id,
                        "operator",
                        selectedOperator.value
                      );
                    }}
                    required
                  />

                  {/* Value Input */}
                  <View style={styles.spacer} />
                  <Text style={styles.label}>
                    Value <Text style={styles.required}>*</Text>
                  </Text>
                  <TextInput
                    style={styles.input}
                    value={criteria.value}
                    onChangeText={(text) =>
                      updateCriteria(criteria.id, "value", text)
                    }
                    placeholder="Enter value"
                    placeholderTextColor="#999"
                  />

                  {/* Remove Button */}
                  <TouchableOpacity
                    style={styles.removeBtn}
                    onPress={() => removeCriteria(criteria.id)}
                  >
                    <Trash2 size={18} color="#d9534f" />
                    <Text style={styles.removeBtnText}>Remove</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}

            {/* Add Criteria Button */}
            <TouchableOpacity style={styles.addBtn} onPress={addCriteria}>
              <Plus size={20} color="#CF2F61" />
              <Text style={styles.addText}>Add Criteria</Text>
            </TouchableOpacity>
          </ScrollView>

          {/* Action Buttons */}
          <View style={styles.overlayActions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.saveBtn,
                filterCriteria.length === 0 && styles.saveBtnDisabled,
              ]}
              onPress={onSave}
              disabled={filterCriteria.length === 0}
            >
              <Text style={styles.saveText}>
                Apply{" "}
                {filterCriteria.length > 0 ? `(${filterCriteria.length})` : ""}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlayContainer: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
  },
  overlayBox: {
    width: "92%",
    maxHeight: "90%",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  header: {
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: "#FFE8F0",
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#CF2F61",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: "#666",
  },
  scrollView: {
    maxHeight: "70%",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#999",
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#AAA",
    textAlign: "center",
  },
  criteriaCard: {
    backgroundColor: "#FAFAFA",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  logicRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  logicLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
  },
  logicButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    borderColor: "#DDD",
    borderRadius: 8,
    alignItems: "center",
    backgroundColor: "#fff",
  },
  logicButtonActive: {
    borderColor: "#CF2F61",
    backgroundColor: "#FFE8F0",
  },
  logicText: {
    fontWeight: "600",
    color: "#666",
    fontSize: 14,
  },
  logicTextActive: {
    color: "#CF2F61",
  },
  spacer: {
    height: 12,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
  },
  required: {
    color: "#CF2F61",
  },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: "#DDD",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 15,
    color: "#333",
  },
  removeBtn: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-end",
    marginTop: 12,
    padding: 8,
    gap: 6,
  },
  removeBtnText: {
    color: "#d9534f",
    fontWeight: "600",
    fontSize: 14,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#CF2F61",
    borderStyle: "dashed",
    padding: 14,
    borderRadius: 12,
    marginTop: 8,
    backgroundColor: "#FFFBFC",
  },
  addText: {
    color: "#CF2F61",
    fontWeight: "700",
    marginLeft: 8,
    fontSize: 15,
  },
  overlayActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: "#E0E0E0",
    alignItems: "center",
  },
  cancelText: {
    fontWeight: "700",
    color: "#333",
    fontSize: 15,
  },
  saveBtn: {
    flex: 1,
    backgroundColor: "#CF2F61",
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#CF2F61",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  saveBtnDisabled: {
    backgroundColor: "#CCC",
    shadowOpacity: 0,
    elevation: 0,
  },
  saveText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
});
