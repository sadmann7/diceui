"use client";

import { useAnimationFrame } from "@base-ui/utils/useAnimationFrame";
import { useControlled } from "@base-ui/utils/useControlled";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import { useStableCallback } from "@base-ui/utils/useStableCallback";
import { useValueAsRef } from "@base-ui/utils/useValueAsRef";
import {
  mergeProps,
  renderElement,
  type RenderProp,
} from "@ui-sdk/react/primitive";
import { cn } from "cn";
import * as React from "react";

import { VisuallyHiddenInput } from "@/registry/bases/ui-sdk/components/visually-hidden-input";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/registry/bases/ui-sdk/ui/command";
import { Input } from "@/registry/bases/ui-sdk/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/registry/bases/ui-sdk/ui/popover";
import { IconPlaceholder } from "@/registry/icons/icon-placeholder";

const ROOT_NAME = "PhoneInput";
const COUNTRY_SELECT_NAME = "PhoneInputCountrySelect";
const FIELD_NAME = "PhoneInputField";

/**
 * @see https://github.com/mukeshsoni/country-telephone-data/blob/master/country_telephone_data.js
 * @format [iso2, dialCode]
 */
const COUNTRY_DATA: [string, string][] = [
  ["af", "93"],
  ["ax", "358"],
  ["al", "355"],
  ["dz", "213"],
  ["as", "1684"],
  ["ad", "376"],
  ["ao", "244"],
  ["ai", "1264"],
  ["ag", "1268"],
  ["ar", "54"],
  ["am", "374"],
  ["aw", "297"],
  ["au", "61"],
  ["at", "43"],
  ["az", "994"],
  ["bs", "1242"],
  ["bh", "973"],
  ["bd", "880"],
  ["bb", "1246"],
  ["by", "375"],
  ["be", "32"],
  ["bz", "501"],
  ["bj", "229"],
  ["bm", "1441"],
  ["bt", "975"],
  ["bo", "591"],
  ["ba", "387"],
  ["bw", "267"],
  ["br", "55"],
  ["io", "246"],
  ["vg", "1284"],
  ["bn", "673"],
  ["bg", "359"],
  ["bf", "226"],
  ["bi", "257"],
  ["kh", "855"],
  ["cm", "237"],
  ["ca", "1"],
  ["cv", "238"],
  ["bq", "599"],
  ["ky", "1345"],
  ["cf", "236"],
  ["td", "235"],
  ["cl", "56"],
  ["cn", "86"],
  ["co", "57"],
  ["km", "269"],
  ["cd", "243"],
  ["cg", "242"],
  ["ck", "682"],
  ["cr", "506"],
  ["ci", "225"],
  ["hr", "385"],
  ["cu", "53"],
  ["cw", "599"],
  ["cy", "357"],
  ["cz", "420"],
  ["dk", "45"],
  ["dj", "253"],
  ["dm", "1767"],
  ["do", "1"],
  ["ec", "593"],
  ["eg", "20"],
  ["sv", "503"],
  ["gq", "240"],
  ["er", "291"],
  ["ee", "372"],
  ["et", "251"],
  ["fk", "500"],
  ["fo", "298"],
  ["fj", "679"],
  ["fi", "358"],
  ["fr", "33"],
  ["gf", "594"],
  ["pf", "689"],
  ["ga", "241"],
  ["gm", "220"],
  ["ge", "995"],
  ["de", "49"],
  ["gh", "233"],
  ["gi", "350"],
  ["gr", "30"],
  ["gl", "299"],
  ["gd", "1473"],
  ["gp", "590"],
  ["gu", "1671"],
  ["gt", "502"],
  ["gg", "44"],
  ["gn", "224"],
  ["gw", "245"],
  ["gy", "592"],
  ["ht", "509"],
  ["hn", "504"],
  ["hk", "852"],
  ["hu", "36"],
  ["is", "354"],
  ["in", "91"],
  ["id", "62"],
  ["ir", "98"],
  ["iq", "964"],
  ["ie", "353"],
  ["im", "44"],
  ["il", "972"],
  ["it", "39"],
  ["jm", "1876"],
  ["jp", "81"],
  ["je", "44"],
  ["jo", "962"],
  ["kz", "7"],
  ["ke", "254"],
  ["ki", "686"],
  ["xk", "383"],
  ["kw", "965"],
  ["kg", "996"],
  ["la", "856"],
  ["lv", "371"],
  ["lb", "961"],
  ["ls", "266"],
  ["lr", "231"],
  ["ly", "218"],
  ["li", "423"],
  ["lt", "370"],
  ["lu", "352"],
  ["mo", "853"],
  ["mk", "389"],
  ["mg", "261"],
  ["mw", "265"],
  ["my", "60"],
  ["mv", "960"],
  ["ml", "223"],
  ["mt", "356"],
  ["mh", "692"],
  ["mq", "596"],
  ["mr", "222"],
  ["mu", "230"],
  ["mx", "52"],
  ["fm", "691"],
  ["md", "373"],
  ["mc", "377"],
  ["mn", "976"],
  ["me", "382"],
  ["ms", "1664"],
  ["ma", "212"],
  ["mz", "258"],
  ["mm", "95"],
  ["na", "264"],
  ["nr", "674"],
  ["np", "977"],
  ["nl", "31"],
  ["nc", "687"],
  ["nz", "64"],
  ["ni", "505"],
  ["ne", "227"],
  ["ng", "234"],
  ["nu", "683"],
  ["nf", "672"],
  ["kp", "850"],
  ["mp", "1670"],
  ["no", "47"],
  ["om", "968"],
  ["pk", "92"],
  ["pw", "680"],
  ["ps", "970"],
  ["pa", "507"],
  ["pg", "675"],
  ["py", "595"],
  ["pe", "51"],
  ["ph", "63"],
  ["pl", "48"],
  ["pt", "351"],
  ["pr", "1"],
  ["qa", "974"],
  ["re", "262"],
  ["ro", "40"],
  ["ru", "7"],
  ["rw", "250"],
  ["bl", "590"],
  ["sh", "290"],
  ["kn", "1869"],
  ["lc", "1758"],
  ["mf", "590"],
  ["pm", "508"],
  ["vc", "1784"],
  ["ws", "685"],
  ["sm", "378"],
  ["st", "239"],
  ["sa", "966"],
  ["sn", "221"],
  ["rs", "381"],
  ["sc", "248"],
  ["sl", "232"],
  ["sg", "65"],
  ["sx", "1721"],
  ["sk", "421"],
  ["si", "386"],
  ["sb", "677"],
  ["so", "252"],
  ["za", "27"],
  ["kr", "82"],
  ["ss", "211"],
  ["es", "34"],
  ["lk", "94"],
  ["sd", "249"],
  ["sr", "597"],
  ["sz", "268"],
  ["se", "46"],
  ["ch", "41"],
  ["sy", "963"],
  ["tw", "886"],
  ["tj", "992"],
  ["tz", "255"],
  ["th", "66"],
  ["tl", "670"],
  ["tg", "228"],
  ["tk", "690"],
  ["to", "676"],
  ["tt", "1868"],
  ["tn", "216"],
  ["tr", "90"],
  ["tm", "993"],
  ["tc", "1649"],
  ["tv", "688"],
  ["vi", "1340"],
  ["ug", "256"],
  ["ua", "380"],
  ["ae", "971"],
  ["gb", "44"],
  ["us", "1"],
  ["uy", "598"],
  ["uz", "998"],
  ["vu", "678"],
  ["va", "39"],
  ["ve", "58"],
  ["vn", "84"],
  ["wf", "681"],
  ["eh", "212"],
  ["ye", "967"],
  ["zm", "260"],
  ["zw", "263"],
];

interface Country {
  code: string;
  name: string;
  dialCode: string;
  flag?: string;
}

function getCountryName(countryCode: string, locale = "en"): string {
  try {
    const regionNames = new Intl.DisplayNames([locale], { type: "region" });
    return regionNames.of(countryCode) ?? countryCode;
  } catch {
    return countryCode;
  }
}

function getFlagEmoji(countryCode: string): string {
  const codePoints = countryCode
    .toUpperCase()
    .split("")
    .map((char) => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}

function getCountries(): Country[] {
  return COUNTRY_DATA.map(([iso2, dialCode]): Country => {
    const code = iso2.toUpperCase();
    return {
      code,
      name: getCountryName(code),
      dialCode: `+${dialCode}`,
      flag: getFlagEmoji(code),
    };
  }).sort((a, b) => a.name.localeCompare(b.name));
}

function detectCountryFromNumber(
  value: string,
  countries: Country[],
): Country | undefined {
  if (!value?.startsWith("+")) return undefined;

  const digits = value.slice(1).replace(/\D/g, "");
  if (!digits) return undefined;

  const sorted = [...countries].sort(
    (a, b) => b.dialCode.length - a.dialCode.length,
  );

  const matches: Country[] = [];
  for (const country of sorted) {
    const dialCode = country.dialCode.slice(1);
    if (digits.startsWith(dialCode)) {
      matches.push(country);
    }
  }

  if (matches.length === 0) return undefined;

  if (matches.length > 1 && matches[0]?.dialCode === "+1") {
    const usCountry = matches.find((c) => c.code === "US");
    if (usCountry) return usCountry;
  }

  return matches[0];
}

function formatPhoneNumber(value: string, countries: Country[]): string {
  if (!value) return "";

  const normalized = value.startsWith("+") ? value : `+${value}`;

  const digits = normalized.slice(1).replace(/\D/g, "");
  if (!digits) return "+";

  const detected = detectCountryFromNumber(`+${digits}`, countries);
  const dialCodeLength = detected
    ? detected.dialCode.slice(1).length
    : Math.min(digits.length, 3);

  const countryCode = digits.slice(0, dialCodeLength);
  const rest = digits.slice(dialCodeLength);

  let formatted = `+${countryCode}`;

  if (rest) {
    formatted += " ";
    for (let i = 0; i < rest.length; i++) {
      if (i > 0 && i % 3 === 0) {
        formatted += " ";
      }
      formatted += rest[i];
    }
  }

  return formatted;
}

type RootElement = HTMLDivElement;

interface StoreState {
  value: string;
  country: string;
  open: boolean;
  startsWithPlus: boolean;
}

interface StoreContextValue {
  state: StoreState;
  setValue: (value: string) => void;
  setCountry: (country: string) => void;
  setOpen: (open: boolean) => void;
  setStartsWithPlus: (startsWithPlus: boolean) => void;
}

const StoreContext = React.createContext<StoreContextValue | null>(null);

function useStoreContext(consumerName: string) {
  const context = React.useContext(StoreContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

function usePhoneInput<T>(selector: (state: StoreState) => T): T {
  return selector(useStoreContext("usePhoneInput").state);
}

interface PhoneInputContextValue {
  rootId: string;
  countries: Country[];
  placeholder: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  invalid?: boolean;
  showFlag: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
}

const PhoneInputContext = React.createContext<PhoneInputContextValue | null>(
  null,
);

function usePhoneInputContext(consumerName: string) {
  const context = React.useContext(PhoneInputContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

interface PhoneInputProps extends React.ComponentProps<"div"> {
  render?: RenderProp;
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  defaultCountry?: string;
  country?: string;
  onCountryChange?: (country: string) => void;
  countries?: Country[];
  name?: string;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  invalid?: boolean;
  showFlag?: boolean;
}

function PhoneInput({
  value: valueProp,
  defaultValue,
  defaultCountry,
  country: countryProp,
  onValueChange,
  onCountryChange,
  countries = getCountries(),
  name,
  placeholder = "Enter phone number",
  disabled,
  required,
  readOnly,
  invalid,
  showFlag = true,
  className,
  render,
  id,
  ref,
  ...props
}: PhoneInputProps) {
  const instanceId = React.useId();
  const rootId = id ?? instanceId;

  const inputRef = React.useRef<HTMLInputElement>(null);

  const [formTrigger, setFormTrigger] = React.useState<RootElement | null>(
    null,
  );
  const composedRef = useMergedRefs(ref, (node) => setFormTrigger(node));
  const isFormControl = formTrigger ? !!formTrigger.closest("form") : true;

  const [value, setValueState] = useControlled({
    controlled: valueProp,
    default: defaultValue ?? "",
    name: ROOT_NAME,
    state: "value",
  });
  const [country, setCountryState] = useControlled({
    controlled: countryProp,
    default: defaultCountry ?? "",
    name: ROOT_NAME,
    state: "country",
  });
  const [open, setOpen] = React.useState(false);
  const [startsWithPlus, setStartsWithPlus] = React.useState(() =>
    (valueProp ?? defaultValue ?? "").startsWith("+"),
  );

  const setValue = useStableCallback((nextValue: string) => {
    if (nextValue === value) return;
    onValueChange?.(nextValue);
    setValueState(nextValue);
  });

  const setCountry = useStableCallback((nextCountry: string) => {
    if (nextCountry === country) return;
    onCountryChange?.(nextCountry);
    setCountryState(nextCountry);
  });

  const storeContextValue = React.useMemo<StoreContextValue>(
    () => ({
      state: { value, country, open, startsWithPlus },
      setValue,
      setCountry,
      setOpen,
      setStartsWithPlus,
    }),
    [value, country, open, startsWithPlus, setValue, setCountry],
  );

  React.useEffect(() => {
    if (!value) return;

    const digits = value.slice(1).replace(/\D/g, "");
    const shouldDetect = startsWithPlus || digits.length >= 10;

    if (!shouldDetect) return;

    const detected = detectCountryFromNumber(value, countries);
    if (detected && detected.code !== country) {
      setCountry(detected.code);
    }
  }, [value, countries, country, setCountry, startsWithPlus]);

  const contextValue = React.useMemo<PhoneInputContextValue>(
    () => ({
      rootId,
      countries,
      placeholder,
      disabled,
      readOnly,
      required,
      invalid,
      showFlag,
      inputRef,
    }),
    [
      rootId,
      countries,
      placeholder,
      disabled,
      required,
      readOnly,
      invalid,
      showFlag,
    ],
  );

  const element = renderElement(
    "div",
    mergeProps(
      {
        role: "group",
        "data-slot": "phone-input",
        "data-disabled": disabled ? "" : undefined,
        "data-invalid": invalid ? "" : undefined,
        "data-readonly": readOnly ? "" : undefined,
        id: rootId,
        ref: composedRef,
        className: cn("cn-phone-input", className),
      },
      props,
    ),
    render,
  );

  return (
    <StoreContext.Provider value={storeContextValue}>
      <PhoneInputContext.Provider value={contextValue}>
        {element}
        {isFormControl && (
          <VisuallyHiddenInput
            type="hidden"
            control={formTrigger}
            name={name}
            value={value}
            disabled={disabled}
            readOnly={readOnly}
            required={required}
          />
        )}
      </PhoneInputContext.Provider>
    </StoreContext.Provider>
  );
}

interface PhoneInputCountrySelectProps
  extends
    React.ComponentProps<typeof Popover>,
    Pick<
      React.ComponentProps<typeof PopoverTrigger>,
      "disabled" | "className"
    > {}

function getCountryScore(country: Country, query: string) {
  const name = country.name.toLowerCase();
  const code = country.code.toLowerCase();
  const dialCode = country.dialCode.toLowerCase();
  const dialDigits = dialCode.replace(/^\+/, "");
  if (code === query || dialCode === query || dialDigits === query) return 5;
  if (name === query) return 4;
  if (
    name.startsWith(query) ||
    dialCode.startsWith(query) ||
    dialDigits.startsWith(query)
  ) {
    return 3;
  }
  if (name.split(/[\s-]+/).some((word) => word.startsWith(query))) return 2;

  const text = `${name} ${dialCode} ${code}`;
  if (text.includes(query)) return 1;

  let index = 0;
  for (const char of text) {
    if (char === query[index]) index++;
    if (index === query.length) return 0.5;
  }
  return 0;
}

function rankCountries(countries: Country[], query: string) {
  const search = query.trim().toLowerCase();
  if (!search) return countries;
  return countries
    .map((country) => ({ country, score: getCountryScore(country, search) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ country }) => country);
}

function PhoneInputCountrySelect({
  disabled: disabledProp,
  className,
  children: _children,
  onOpenChange: onOpenChangeProp,
  ...props
}: PhoneInputCountrySelectProps) {
  const { countries, inputRef, disabled, showFlag } =
    usePhoneInputContext(COUNTRY_SELECT_NAME);
  const focusFrame = useAnimationFrame();
  const {
    state: { country, open },
    setCountry,
    setOpen,
  } = useStoreContext(COUNTRY_SELECT_NAME);
  const onOpenChangeRef = useValueAsRef(onOpenChangeProp);

  const isDisabled = disabledProp || disabled;

  const countryContext = countries.find((c) => c.code === country);

  const [query, setQuery] = React.useState("");
  const [prevOpen, setPrevOpen] = React.useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setQuery("");
  }

  const rankedCountries = rankCountries(countries, query);

  const onOpenChange: NonNullable<
    React.ComponentProps<typeof Popover>["onOpenChange"]
  > = React.useCallback(
    (open, eventDetails) => {
      setOpen(open);
      onOpenChangeRef.current?.(open, eventDetails);
    },
    [setOpen, onOpenChangeRef],
  );

  return (
    <Popover open={open} onOpenChange={onOpenChange} {...props}>
      <PopoverTrigger
        render={(props) => (
          <button {...props} data-slot="phone-input-country-select" />
        )}
        disabled={isDisabled}
        className={cn("cn-phone-input-country-select", className)}
      >
        {!countryContext ? (
          <div className="cn-phone-input-country-select-2" />
        ) : (
          showFlag &&
          countryContext.flag && (
            <div className="cn-phone-input-country-select-3">
              {countryContext.flag}
            </div>
          )
        )}
        <IconPlaceholder
          lucide="ChevronDown"
          tabler="IconChevronDown"
          hugeicons="ArrowDown01Icon"
          phosphor="CaretDownIcon"
          remixicon="RiArrowDownSLine"
          className="cn-phone-input-country-select-4"
        />
      </PopoverTrigger>
      <PopoverContent className="cn-phone-input-country-select-5" align="start">
        <Command query={query} onQueryChange={setQuery} filter={false}>
          <CommandInput placeholder="Search country..." />
          <CommandEmpty>No country found.</CommandEmpty>
          <CommandList>
            <CommandGroup>
              {rankedCountries.map((c) => (
                <CommandItem
                  key={c.code}
                  value={c.code}
                  label={c.name}
                  onSelect={() => {
                    setCountry(c.code);
                    setOpen(false);
                    focusFrame.request(() => {
                      inputRef.current?.focus();
                    });
                  }}
                >
                  {showFlag && c.flag && (
                    <span className="cn-phone-input-country-select-6">
                      {c.flag}
                    </span>
                  )}
                  <span className="cn-phone-input-country-select-7">
                    {c.name}
                  </span>
                  <span className="cn-phone-input-country-select-8">
                    {c.dialCode}
                  </span>
                  <IconPlaceholder
                    lucide="Check"
                    tabler="IconCheck"
                    hugeicons="Tick02Icon"
                    phosphor="CheckIcon"
                    remixicon="RiCheckLine"
                    className={cn(
                      "cn-phone-input-country-select-9",
                      country === c.code ? "opacity-100" : "opacity-0",
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function PhoneInputField({
  defaultValue: _defaultValue,
  onChange: onChangeProp,
  className,
  disabled: disabledProp,
  readOnly: readOnlyProp,
  required: requiredProp,
  ref,
  ...props
}: React.ComponentProps<"input">) {
  const {
    inputRef,
    disabled,
    invalid,
    readOnly,
    required,
    placeholder,
    countries,
  } = usePhoneInputContext(FIELD_NAME);
  const {
    state: { value },
    setValue,
    setStartsWithPlus,
  } = useStoreContext(FIELD_NAME);

  const composedRef = useMergedRefs(ref, inputRef);

  const onChangeRef = useValueAsRef(onChangeProp);

  const isDisabled = disabledProp || disabled;
  const isReadOnly = readOnlyProp || readOnly;
  const isRequired = requiredProp || required;

  const onChange = React.useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      if (isDisabled || isReadOnly) return;

      onChangeRef.current?.(event);
      if (event.defaultPrevented) return;

      const inputValue = event.target.value;

      const startsWithPlus = inputValue.startsWith("+");
      const digits = inputValue.replace(/\D/g, "");
      const newValue = digits ? `+${digits}` : startsWithPlus ? "+" : "";
      setStartsWithPlus(startsWithPlus);
      setValue(newValue);
    },
    [setValue, setStartsWithPlus, onChangeRef, isDisabled, isReadOnly],
  );

  const displayValue = React.useMemo(() => {
    return formatPhoneNumber(value, countries);
  }, [value, countries]);

  return (
    <Input
      type="tel"
      inputMode="tel"
      aria-required={isRequired}
      aria-invalid={invalid}
      render={(inputProps) => (
        <input {...inputProps} data-slot="phone-input-field" />
      )}
      disabled={isDisabled}
      readOnly={isReadOnly}
      required={isRequired}
      {...props}
      ref={composedRef}
      className={cn("cn-phone-input-field", className)}
      placeholder={placeholder}
      value={displayValue}
      onChange={onChange}
    />
  );
}

export {
  PhoneInput,
  PhoneInputCountrySelect,
  PhoneInputField,
  type PhoneInputProps,
  usePhoneInput,
};
