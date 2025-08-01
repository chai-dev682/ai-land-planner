import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { generateLotData, exportLotDataAsCSV, type LotData } from '@/utils/layoutCalculations';
import { Download, Search, ArrowUpDown } from 'lucide-react';

interface LotListTabProps {
  analysisData: any;
  projectId: string;
  highlightedLot: number | null;
  onLotClick: (lotNumber: number) => void;
}

type SortField = keyof LotData;
type SortDirection = 'asc' | 'desc';

export const LotListTab: React.FC<LotListTabProps> = ({
  analysisData,
  projectId,
  highlightedLot,
  onLotClick
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<SortField>('lotNumber');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [filterBuildable, setFilterBuildable] = useState<string>('all');
  const { toast } = useToast();

  const lotData = useMemo(() => generateLotData(analysisData), [analysisData]);

  // Filter and sort lot data
  const filteredAndSortedLots = useMemo(() => {
    let filtered = lotData;

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(lot => 
        lot.lotNumber.toString().includes(searchTerm) ||
        lot.area.toString().includes(searchTerm) ||
        lot.orientation.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply buildable filter
    if (filterBuildable !== 'all') {
      filtered = filtered.filter(lot => lot.buildable === filterBuildable);
    }

    // Apply sorting
    filtered.sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }
      
      const aStr = aVal.toString();
      const bStr = bVal.toString();
      return sortDirection === 'asc' 
        ? aStr.localeCompare(bStr)
        : bStr.localeCompare(aStr);
    });

    return filtered;
  }, [lotData, searchTerm, sortField, sortDirection, filterBuildable]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const handleExportCSV = () => {
    try {
      exportLotDataAsCSV(filteredAndSortedLots, projectId);
      toast({
        title: "Export Complete",
        description: "Lot list exported as CSV file"
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) return <ArrowUpDown className="h-3 w-3 opacity-50" />;
    return <ArrowUpDown className={`h-3 w-3 ${sortDirection === 'desc' ? 'rotate-180' : ''}`} />;
  };

  const getBuildableColor = (buildable: string) => {
    return buildable === 'Yes' ? 'default' : 'destructive';
  };

  return (
    <div className="space-y-4">
      {/* Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Lot List ({filteredAndSortedLots.length} lots)</span>
            <Button onClick={handleExportCSV} size="sm" className="flex items-center gap-2">
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search lots..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            <Select value={filterBuildable} onValueChange={setFilterBuildable}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Filter by buildable" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Lots</SelectItem>
                <SelectItem value="Yes">Buildable Only</SelectItem>
                <SelectItem value="No">Non-buildable Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Lot Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleSort('lotNumber')}
                  >
                    <div className="flex items-center gap-2">
                      Lot #
                      {getSortIcon('lotNumber')}
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleSort('area')}
                  >
                    <div className="flex items-center gap-2">
                      Area (sf)
                      {getSortIcon('area')}
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleSort('width')}
                  >
                    <div className="flex items-center gap-2">
                      Width (ft)
                      {getSortIcon('width')}
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleSort('depth')}
                  >
                    <div className="flex items-center gap-2">
                      Depth (ft)
                      {getSortIcon('depth')}
                    </div>
                  </TableHead>
                  <TableHead>Faces Road</TableHead>
                  <TableHead>Buildable</TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleSort('orientation')}
                  >
                    <div className="flex items-center gap-2">
                      Orientation
                      {getSortIcon('orientation')}
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleSort('houseFootprint')}
                  >
                    <div className="flex items-center gap-2">
                      House SF
                      {getSortIcon('houseFootprint')}
                    </div>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAndSortedLots.map((lot) => (
                  <TableRow 
                    key={lot.lotNumber}
                    className={`cursor-pointer hover:bg-muted/30 transition-colors ${
                      highlightedLot === lot.lotNumber ? 'bg-primary/20' : ''
                    }`}
                    onClick={() => onLotClick(lot.lotNumber)}
                  >
                    <TableCell className="font-medium">
                      {lot.lotNumber}
                    </TableCell>
                    <TableCell>{lot.area.toLocaleString()}</TableCell>
                    <TableCell>{lot.width}</TableCell>
                    <TableCell>{lot.depth}</TableCell>
                    <TableCell>{lot.frontage}</TableCell>
                    <TableCell>
                      <Badge variant={getBuildableColor(lot.buildable)}>
                        {lot.buildable}
                      </Badge>
                    </TableCell>
                    <TableCell className="capitalize">{lot.orientation}</TableCell>
                    <TableCell>
                      {lot.houseFootprint > 0 ? lot.houseFootprint.toLocaleString() : '-'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          
          {filteredAndSortedLots.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              {searchTerm || filterBuildable !== 'all' 
                ? "No lots match your filters" 
                : "No lot data available"
              }
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};