import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./client/index.html", "./client/src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        card: {
          DEFAULT: "var(--card)",
          foreground: "var(--card-foreground)",
        },
        popover: {
          DEFAULT: "var(--popover)",
          foreground: "var(--popover-foreground)",
        },
        primary: {
          DEFAULT: "var(--primary)",
          foreground: "var(--primary-foreground)",
        },
        secondary: {
          DEFAULT: "var(--secondary)",
          foreground: "var(--secondary-foreground)",
        },
        muted: {
          DEFAULT: "var(--muted)",
          foreground: "var(--muted-foreground)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          foreground: "var(--accent-foreground)",
        },
        destructive: {
          DEFAULT: "var(--destructive)",
          foreground: "var(--destructive-foreground)",
        },
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
        chart: {
          "1": "var(--chart-1)",
          "2": "var(--chart-2)",
          "3": "var(--chart-3)",
          "4": "var(--chart-4)",
          "5": "var(--chart-5)",
        },
        sidebar: {
          DEFAULT: "var(--sidebar)",
          foreground: "var(--sidebar-foreground)",
          primary: "var(--sidebar-primary)",
          "primary-foreground": "var(--sidebar-primary-foreground)",
          accent: "var(--sidebar-accent)",
          "accent-foreground": "var(--sidebar-accent-foreground)",
          border: "var(--sidebar-border)",
          ring: "var(--sidebar-ring)",
        },
        // Red Team Automation specific colors
        vulnerability: {
          critical: "hsl(0, 84%, 60%)",
          high: "hsl(15, 100%, 62%)",
          medium: "hsl(39, 84%, 56%)",
          low: "hsl(125, 65%, 55%)",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
        serif: ["var(--font-serif)"],
        mono: ["var(--font-mono)"],
      },
      keyframes: {
        "accordion-down": {
          from: {
            height: "0",
          },
          to: {
            height: "var(--radix-accordion-content-height)",
          },
        },
        "accordion-up": {
          from: {
            height: "var(--radix-accordion-content-height)",
          },
          to: {
            height: "0",
          },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        scan: {
          "0%": { left: "-100%" },
          "100%": { left: "100%" },
        },
        pulse: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.5" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        shimmer: "shimmer 2s infinite",
        scan: "scan 2s infinite",
        pulse: "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
      boxShadow: {
        "vulnerability": "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
        "panel": "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
      },
      backdropBlur: {
        xs: "2px",
      },
      spacing: {
        "18": "4.5rem",
        "88": "22rem",
      },
      zIndex: {
        "9999": "9999",
        "10000": "10000",
        "10001": "10001",
      },
    },
  },
  plugins: [
    require("tailwindcss-animate"), 
    require("@tailwindcss/typography"),
    // Custom plugin for vulnerability severity classes
    function({ addUtilities }: { addUtilities: any }) {
      const vulnerabilityUtilities = {
        '.vulnerability-critical': {
          background: 'linear-gradient(135deg, hsl(0, 84%, 60%, 0.1) 0%, hsl(0, 84%, 60%, 0.05) 100%)',
          borderLeft: '4px solid hsl(0, 84%, 60%)',
        },
        '.vulnerability-high': {
          background: 'linear-gradient(135deg, hsl(15, 100%, 62%, 0.1) 0%, hsl(15, 100%, 62%, 0.05) 100%)',
          borderLeft: '4px solid hsl(15, 100%, 62%)',
        },
        '.vulnerability-medium': {
          background: 'linear-gradient(135deg, hsl(39, 84%, 56%, 0.1) 0%, hsl(39, 84%, 56%, 0.05) 100%)',
          borderLeft: '4px solid hsl(39, 84%, 56%)',
        },
        '.vulnerability-low': {
          background: 'linear-gradient(135deg, hsl(125, 65%, 55%, 0.1) 0%, hsl(125, 65%, 55%, 0.05) 100%)',
          borderLeft: '4px solid hsl(125, 65%, 55%)',
        },
        '.scan-progress': {
          background: 'linear-gradient(90deg, hsl(173, 58%, 39%) 0%, hsl(262, 83%, 58%) 100%)',
          backgroundSize: '200% 100%',
          animation: 'shimmer 2s infinite',
        },
        '.tab-active': {
          background: 'linear-gradient(135deg, hsl(173, 58%, 39%) 0%, hsl(262, 83%, 58%) 100%)',
          color: 'white',
        },
        '.floating-panel': {
          position: 'fixed',
          top: '20px',
          right: '20px',
          zIndex: '9999',
          maxWidth: '95vw',
          maxHeight: '90vh',
          overflow: 'hidden',
        },
        '.minimized-icon': {
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          zIndex: '10000',
          width: '60px',
          height: '60px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, hsl(173, 58%, 39%) 0%, hsl(262, 83%, 58%) 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          boxShadow: '0 10px 25px hsl(0, 0%, 0%, 0.3)',
          transition: 'all 0.3s ease',
        },
        '.minimized-icon:hover': {
          transform: 'scale(1.1)',
          boxShadow: '0 15px 35px hsl(0, 0%, 0%, 0.4)',
        },
        '.code-block': {
          background: 'hsl(224, 71%, 4%)',
          fontFamily: 'var(--font-mono)',
          fontSize: '0.875rem',
          border: '1px solid var(--border)',
        },
      };

      addUtilities(vulnerabilityUtilities);
    },
  ],
} satisfies Config;
