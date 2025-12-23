import React from "react";
import { StyleSheet, Text, View } from "react-native";
import ModalDropdown from "react-native-modal-dropdown";

interface CustomDropdownProps {
  options: string[];
  value?: string;
  placeholder?: string;
  onSelect: (index: string, value: string) => void;
  required?: boolean;
  label?: string;
  disabled?: boolean;
  style?: any;
  dropdownListStyle?: any;
}

export default function DropdownMenu({
  options,
  value,
  placeholder = "Select an option",
  onSelect,
  required = false,
  label,
  disabled = false,
  style,
  dropdownListStyle,
}: CustomDropdownProps) {
  return (
    <View style={[styles.container, style]}>
      {label && (
        <Text style={styles.label}>
          {label}
          {required && <Text style={styles.required}> *</Text>}
        </Text>
      )}

      <View style={styles.dropdownWrapper}>
        <ModalDropdown
          options={options}
          defaultValue={value || placeholder}
          onSelect={onSelect}
          style={[styles.dropdown, disabled && styles.dropdownDisabled]}
          dropdownStyle={[styles.dropdownList, dropdownListStyle]}
          dropdownTextStyle={styles.dropdownOptionText}
          dropdownTextHighlightStyle={styles.dropdownOptionHighlight}
          textStyle={[
            styles.dropdownText,
            !value && styles.placeholderText,
            disabled && styles.disabledText,
          ]}
          disabled={disabled}
          showsVerticalScrollIndicator={false}
          adjustFrame={(style) => {
            // Adjust dropdown position to appear below the button and align left
            const adjustedStyle = {
              ...style,
              top: (style.top || 0) + 4,
              left: (style.left || 0) - 16,
              right: (style.right || 0) + 16,
            };
            return adjustedStyle;
          }}
        />

        {/* Dropdown Arrow Icon */}
        <View style={styles.iconContainer}>
          <Text style={[styles.icon, disabled && styles.iconDisabled]}>▼</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    marginBottom: 4,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
    color: "#333",
  },
  required: {
    color: "#CF2F61",
    fontSize: 16,
  },
  dropdownWrapper: {
    position: "relative",
  },
  dropdown: {
    borderWidth: 1.5,
    borderColor: "#DDD",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    paddingRight: 40,
    backgroundColor: "#FFFFFF",
    minHeight: 50,
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  dropdownDisabled: {
    backgroundColor: "#F5F5F5",
    borderColor: "#E0E0E0",
    opacity: 0.7,
  },
  dropdownList: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    marginTop: 4,
    minWidth: 250,
    maxHeight: 280,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
    backgroundColor: "#FFFFFF",
  },
  dropdownText: {
    fontSize: 15,
    color: "#333",
    fontWeight: "500",
  },
  placeholderText: {
    color: "#999",
    fontWeight: "400",
  },
  disabledText: {
    color: "#AAA",
  },
  dropdownOptionText: {
    fontSize: 15,
    color: "#333",
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontWeight: "400",
  },
  dropdownOptionHighlight: {
    backgroundColor: "#FFE8F0",
    color: "#CF2F61",
    fontWeight: "600",
  },
  iconContainer: {
    position: "absolute",
    right: 16,
    top: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    pointerEvents: "none",
  },
  icon: {
    fontSize: 12,
    color: "#CF2F61",
    fontWeight: "bold",
  },
  iconDisabled: {
    color: "#AAA",
  },
});
