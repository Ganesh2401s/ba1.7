// "use client";

// import { Moon, Sun, Monitor } from "lucide-react";
// import { useTheme } from "next-themes";
// import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
// import { cn } from "@/lib/utils";

// export default function ThemeToggleGrp() {
//   const { theme = "system", setTheme } = useTheme();

//   return (
//     <ToggleGroup
//       type="single"
//       value={theme}
//       onValueChange={(value) => {
//         if (value) setTheme(value);
//       }}
//       className="gap-0 rounded-md border p-0.5"
//     >
//       <ToggleGroupItem
//         value="light"
//         aria-label="Light mode"
//         className="data-[state=on]:bg-background h-8 w-8 rounded-sm data-[state=on]:shadow-sm"
//       >
//         <Sun className="h-4 w-4" />
//       </ToggleGroupItem>

//       <ToggleGroupItem
//         value="dark"
//         aria-label="Dark mode"
//         className={cn(
//           "data-[state=on]:bg-background h-8 w-8 rounded-sm data-[state=on]:shadow-sm",
//         )}
//       >
//         <Moon className="h-4 w-4" />
//       </ToggleGroupItem>

//       <ToggleGroupItem
//         value="system"
//         aria-label="System theme"
//         className="data-[state=on]:bg-background h-8 w-8 rounded-sm data-[state=on]:shadow-sm"
//       >
//         <Monitor className="h-4 w-4" />
//       </ToggleGroupItem>
//     </ToggleGroup>
//   );
// }
