"use client";

import { useState, useEffect } from 'react';
import { interviewAction } from "./interview";
import { useParams } from 'next/navigation';
import { KANBAN_CARDS, type KanbanCardData } from "@/lib/dashboard/kanban-content";

export default function AutoLoadComponent() {
  const interviewCards = KANBAN_CARDS.interview;
  const params = useParams<{ id: string }>();
  const id = params.id;
  const card = interviewCards.find((item) => item.id === id) as KanbanCardData | undefined;
  const jobTitle = card?.title || 'Unknown Job Title';
  const [data, setData] = useState<string>('Loading...');
  let interviewQuestions: React.ReactElement | null = null;

  useEffect(() => {
    async function load() {
      const res = await interviewAction({ params: { id } });
      setData(res.message);
    }
    load();
  }, []);
  if (data !== 'Loading...') {
    const interviewData = JSON.parse(data);
    let questions: Array<string> = [];
    let answers: Array<string> = [];

    for (let i = 1; i <= 15; i++) {
        questions.push(interviewData[`question${i}`]);
        answers.push(interviewData[`answer${i}`]);
    }
        

  interviewQuestions = 
      <ul className={`mt-5 space-y-3`}>
        <h2 className="text-2xl font-bold tracking-tight text-white">
          Interview for: {jobTitle}
        </h2>
          {questions.map((question, index) => (
            <li key={index}>
              <article className="rounded-2xl border border-white/10 bg-midnight-card/70 p-4 transition hover:border-accent/40 sm:p-5">
              <h3 className="text-base font-bold text-white">Question {index+1}: {question}</h3>
                <p className="mt-1 text-sm text-white/70">
                    <i>{interviewData[`answer${index+1}`]}</i>
                </p>
              </article>
            </li>
      ))}
      </ul>;
  }

  if (data === 'Loading...') {
    return <section className="mx-auto w-full max-w-3xl">Loading...</section>;
  } else return <section className="mx-auto w-full max-w-3xl">{interviewQuestions}</section>
}