import { useEffect, useState } from "react";

const API_BASE_URL = "http://localhost:4000"

export const useFetch = (url: string, options: RequestInit) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(url, options);

        if (!response.ok) {
          const err = await response.json();
          throw new Error(err?.message || "Erreur serveur");
        }

        const result = await response.json();
        setData(result);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [url]);

  return { data, loading, error };
};

export const useGetList = (page: number = 1) => {
  const safePage = Math.max(1, Math.min(Math.trunc(page), 500));

  const url = `${API_BASE_URL}/api/movies?page=${safePage}`;

  const options: RequestInit = {
    method: "GET",
  };

  const { data, loading, error } = useFetch(url, options);

  return {
    movies: data?.results ?? [],
    totalPages: data?.total_pages ?? 1,
    loading,
    error,
  };
};

export const useGetGenres = () => {
  const url = `${API_BASE_URL}/api/genres`;

  const options: RequestInit = {
    method: "GET",
  };

  const { data, loading, error } = useFetch(url, options);

  const genres =
    data?.genres?.reduce((acc: Record<number, string>, genre: any) => {
      acc[genre.id] = genre.name;
      return acc;
    }, {}) ?? {};

  return {
    genres,
    loading,
    error,
  };
};
