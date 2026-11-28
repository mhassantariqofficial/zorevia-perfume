import { useEffect } from "react";

const DEFAULT_TITLE = "Zorevia Perfume";

const usePageTitle = (title, description) => {
  useEffect(() => {
    document.title = title ? `${title} | Zorevia` : DEFAULT_TITLE;
    if (description) {
      const meta = document.querySelector('meta[name="description"]');
      if (meta) meta.setAttribute("content", description);
    }
  }, [title, description]);
};

export default usePageTitle;
