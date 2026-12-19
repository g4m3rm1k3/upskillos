#include <iostream>
#include <chrono>
#include <thread>
#include <mutex>
#include <condition_variable>
using namespace std;

mutex mtx;
condition_variable cv;
int item = 0;
bool ready = false;

void producer() {
    for (int i=1; i<=2; i++) {
        this_thread::sleep_for(chrono::milliseconds(10));
        {
            unique_lock<mutex> lock(mtx);
            item = i;
            ready = true;
            cout << "producer: put " << i << "\n";
        }
        cv.notify_one();   // wake consumer
        this_thread::sleep_for(chrono::milliseconds(5));
    }
}

void consumer() {
    for (int i=0; i<2; i++) {
        unique_lock<mutex> lock(mtx);
        cv.wait(lock, []{ return ready; });   // atomic: releases lock while waiting
        cout << "consumer: got " << item << "\n";
        ready = false;
    }
}

int main() {
    thread prod(producer), cons(consumer);
    prod.join(); cons.join();
    cout << "done\n";
    return 0;
}
