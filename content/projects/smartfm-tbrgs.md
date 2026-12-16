# SmartFM & TBRGS — Multi-Agent Capacitated Vehicle Routing & Traffic Flow Prediction

## Overview
Dynamic fleet coordination and traffic-aware routing system pairing operations research optimization with time-series travel-time forecasting.

## Vehicle Routing Engine
- Implemented a **Capacitated Vehicle Routing Problem (CVRP)** baseline solver using **Google OR-Tools**.
- Extended the baseline solver into a multi-agent routing architecture for dynamic fleet coordination.

## Traffic Flow Prediction
- Built and compared **LSTM**, **GRU**, and **LightGBM** traffic flow prediction models.
- Supplied predicted travel-time estimates directly to the routing engine to adapt routes to changing traffic conditions.
