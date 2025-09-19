import { useState } from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";
import QueryInterface from "../query/QueryInterface";
import ProcessingPipeline from "../processing/ProcessingPipeline";
import ResultsSidebar from "../results/ResultsSidebar";
import OutputPanel from "../output/OutputPanel";
import { useRAHYAB } from "@/hooks/use-rahyab";

export default function MainLayout() {
  const { activeQueryId, useQueryData } = useRAHYAB();
  const queryData = useQueryData(activeQueryId);
  
  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground" dir="rtl">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <QueryInterface />
        
        <div className="flex-1 overflow-hidden">
          <div className="h-full grid grid-cols-1 xl:grid-cols-3 gap-6 p-6">
            <div className="xl:col-span-2 space-y-6 overflow-y-auto scrollbar-thin">
              <ProcessingPipeline queryData={queryData.data} />
            </div>
            
            <div className="space-y-6 overflow-y-auto scrollbar-thin">
              <ResultsSidebar queryData={queryData.data} />
            </div>
          </div>
        </div>

        <OutputPanel result={queryData.data?.result} queryId={activeQueryId} />
      </div>
    </div>
  );
}
