import { Search, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface SearchBarProps {
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
  onFilterClick?: () => void;
  showFilter?: boolean;
}

const SearchBar = ({ 
  placeholder = "কোর্স বা ইনস্টিটিউট লিখুন...", 
  value, 
  onChange,
  onFilterClick,
  showFilter = true
}: SearchBarProps) => {
  return (
    <div className="flex gap-2">
      <div className="flex-1 relative">
        <Search 
          size={18} 
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" 
        />
        <Input
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          className="w-full h-12 pl-10 pr-4 bg-card border-border rounded-xl text-sm"
        />
      </div>
      {showFilter && (
        <Button 
          variant="outline" 
          size="icon" 
          onClick={onFilterClick}
          className="h-12 w-12 rounded-xl border-border flex-shrink-0"
        >
          <SlidersHorizontal size={18} />
        </Button>
      )}
    </div>
  );
};

export default SearchBar;
