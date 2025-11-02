import React, { useState, useCallback } from 'react';
import { View, TextInput, StyleSheet, TouchableOpacity, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export type HookupFilter = 'all' | 'full' | 'partial';

interface SearchBarProps {
  onSearchChange: (query: string) => void;
  onFilterChange: (filter: HookupFilter) => void;
  currentFilter: HookupFilter;
  resultCount: number;
  totalCount: number;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  onSearchChange,
  onFilterChange,
  currentFilter,
  resultCount,
  totalCount,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchChange = useCallback((text: string) => {
    setSearchQuery(text);
    onSearchChange(text);
  }, [onSearchChange]);

  const clearSearch = useCallback(() => {
    setSearchQuery('');
    onSearchChange('');
  }, [onSearchChange]);

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
        <TextInput
          style={styles.input}
          placeholder="Search by name, city, or state..."
          value={searchQuery}
          onChangeText={handleSearchChange}
          accessibilityLabel="Search campgrounds"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={clearSearch} style={styles.clearButton}>
            <Ionicons name="close-circle" size={20} color="#666" />
          </TouchableOpacity>
        )}
      </View>
      
      <View style={styles.filtersContainer}>
        <TouchableOpacity
          style={[styles.filterButton, currentFilter === 'all' && styles.filterButtonActive]}
          onPress={() => onFilterChange('all')}
        >
          <Text style={[styles.filterText, currentFilter === 'all' && styles.filterTextActive]}>
            All
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterButton, currentFilter === 'full' && styles.filterButtonActive]}
          onPress={() => onFilterChange('full')}
        >
          <Text style={[styles.filterText, currentFilter === 'full' && styles.filterTextActive]}>
            Full
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterButton, currentFilter === 'partial' && styles.filterButtonActive]}
          onPress={() => onFilterChange('partial')}
        >
          <Text style={[styles.filterText, currentFilter === 'partial' && styles.filterTextActive]}>
            Partial
          </Text>
        </TouchableOpacity>
      </View>
      
      <Text style={styles.resultCount}>
        Showing {resultCount} of {totalCount} campgrounds
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 50,
    left: 10,
    right: 10,
    zIndex: 1000,
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    height: 40,
    fontSize: 14,
  },
  clearButton: {
    padding: 4,
  },
  filtersContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
  },
  filterButtonActive: {
    backgroundColor: '#007AFF',
  },
  filterText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#666',
  },
  filterTextActive: {
    color: '#fff',
  },
  resultCount: {
    fontSize: 11,
    color: '#666',
    textAlign: 'center',
  },
});

